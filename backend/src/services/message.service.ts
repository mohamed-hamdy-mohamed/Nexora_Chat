import {
  MessageItem,
  MessageLike,
  SendMessagePayload,
} from "../types/message.js";
import { assertMember, getMemberShipAnyStatus } from "../utils/memberShip.js";
import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import HttpError from "../utils/httpError.js";
import MemberShip from "../models/member.model.js";
import { assertValidAudio } from "../utils/assert-audio.js";
import createUploadSignature from "./upload.service.js";
import { assertValidImage } from "../utils/assert-image.js";

const DEFAULT_LIMIT = 30;

export const toMessageItem = (message: MessageLike): MessageItem => ({
  id: message._id.toString(),
  conversationId: message.conversationId.toString(),
  senderId: message.senderId.toString(),
  type: message.type ?? "text",
  text: message.text ?? "",
  audio: message.audio
    ? { url: message.audio.url, durationSec: message.audio.durationSec }
    : null,
  image: message.image
    ? {
        url: message.image.url,
        width: message.image.width,
        height: message.image.height,
      }
    : null,
  createdAt: message.createdAt.toISOString(),
});

export const sendMessage = async (
  conversationId: string,
  senderId: string,
  payload: SendMessagePayload,
): Promise<MessageItem> => {
  await assertMember(conversationId, senderId);
  if (payload.type === "audio") {
    assertValidAudio(conversationId, payload.audio);
  }

  if (payload.type === "image") {
    assertValidImage(conversationId, payload.image);
  }

  const session = await mongoose.startSession();

  try {
    let message;
    await session.withTransaction(async () => {
      const [created] = await Message.create(
        [{ conversationId, senderId, ...payload }],
        { session },
      );
      await Conversation.updateOne(
        { _id: conversationId },
        { lastMessage: created._id, lastMessageAt: created.createdAt },
        { session },
      );
      message = created;
    });

    return toMessageItem(message!);
  } finally {
    await session.endSession();
  }
};

export const listMessages = async (
  conversationId: string,
  senderId: string,
  before?: string,
  limit: number = DEFAULT_LIMIT,
): Promise<{ messages: MessageItem[]; nextCursor: string | null }> => {
  // any status: a former member can read the history that was visible to him

  const membership = await getMemberShipAnyStatus(conversationId, senderId);
  if (!membership)
    throw new HttpError(403, "You are not a member of this conversation.");

  const idFilter: Record<string, unknown> = {};
  if (before) idFilter.$lt = before;

  if ((membership.status ?? "active") !== "active") {
    // a former member reads only up to the moment he left
    if (!membership.lastVisibleMessageId)
      return { messages: [], nextCursor: null };
    idFilter.$lte = membership.lastVisibleMessageId;
  }

  const filter =
    Object.keys(idFilter).length > 0
      ? { conversationId, _id: idFilter }
      : { conversationId };

  const found = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = found.length > limit;
  const page = hasMore ? found.slice(0, limit) : found;
  const oldest = page[page.length - 1];

  return {
    messages: [...page].reverse().map(toMessageItem),
    nextCursor: hasMore && oldest ? oldest._id.toString() : null,
  };
};

// Mask As Read Message
export const markRead = async (
  conversationId: string,
  userId: string,
  messageId: string,
): Promise<boolean> => {
  await assertMember(conversationId, userId);

  const exists = await Message.exists({ _id: messageId, conversationId });
  if (!exists) throw new HttpError(404, "Message not found.");

  const results = await MemberShip.updateOne(
    {
      conversationId,
      userId,
      $or: [
        { lastReadMessageId: { $exists: false } },
        { lastReadMessageId: { $lt: messageId } },
      ],
    },
    { lastReadMessageId: messageId },
  );

  return results.modifiedCount > 0;
};
