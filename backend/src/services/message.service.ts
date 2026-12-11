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
import { assertValidImage } from "../utils/assert-image.js";
import { destroyAsset } from "./upload.service.js";
import { unhideConversation } from "./conversation.service.js";

const DEFAULT_LIMIT = 30;

export const toMessageItem = (message: MessageLike): MessageItem => {
  const deleted = Boolean(message.deletedAt);
  return {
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

    editedAt: message.editedAt?.toISOString(),
    deleted,
    createdAt: message.createdAt.toISOString(),
  };
};

// Post Send Message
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
      await unhideConversation(conversationId);
      message = created;
    });

    return toMessageItem(message!);
  } finally {
    await session.endSession();
  }
};

// Get All Messages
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

  if (membership.clearedBeforeMessageId)
    idFilter.$gt = membership.clearedBeforeMessageId;

  if ((membership.status ?? "active") !== "active") {
    // a former member reads only up to the moment he left
    if (!membership.lastVisibleMessageId)
      return { messages: [], nextCursor: null };
    idFilter.$lte = membership.lastVisibleMessageId;
  }

  const filter = {
    conversationId,
    hiddenFor: { $ne: senderId }, // messages I deleted for myself
    ...(Object.keys(idFilter).length > 0 ? { _id: idFilter } : {}),
  };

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

// Edit Message
const EDIT_WINDOW_MS = 15 * 60 * 1000;

export const editMessage = async (
  conversationId: string,
  userId: string,
  messageId: string,
  text: string,
): Promise<MessageItem | null> => {
  await assertMember(conversationId, userId);

  const message = await Message.findOne({ _id: messageId, conversationId });

  if (!message || message.deletedAt) {
    throw new HttpError(404, "Message not found.");
  }

  if (message.senderId.toString() !== userId) {
    throw new HttpError(403, "You can only edit your own messages.");
  }

  if (message.type !== "text" && message.type !== "image") {
    throw new HttpError(400, "This message cannot be edited.");
  }

  if (Date.now() - message.createdAt.getTime() > EDIT_WINDOW_MS) {
    throw new HttpError(400, "You can only edit a message within 15 minutes.");
  }
  if ((message.text ?? "") === text) return null; // nothing changed

  message.text = text;
  message.editedAt = new Date();
  await message.save();
  return toMessageItem(message);
};

// Delete Message
const DELETE_FOR_EVERYONE_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;

export const deleteMessage = async (
  conversationId: string,
  userId: string,
  messageId: string,
  scope: "me" | "everyone",
): Promise<MessageItem | null> => {
  await assertMember(conversationId, userId);

  const message = await Message.findOne({ _id: messageId, conversationId });
  if (!message) throw new HttpError(404, "Message not found.");
  if (message.type === "system")
    throw new HttpError(400, "System messages cannot be deleted.");

  // delete for me: only hide it from my own view
  if (scope === "me") {
    await Message.updateOne(
      { _id: messageId },
      { $addToSet: { hiddenFor: userId } },
    );
    return null;
  }

  // delete for everyone: sender only, within the time limit
  if (message.senderId.toString() !== userId) {
    throw new HttpError(
      403,
      "You can only delete your own messages for everyone.",
    );
  }
  if (message.deletedAt) return null;
  if (
    Date.now() - message.createdAt.getTime() >
    DELETE_FOR_EVERYONE_WINDOW_MS
  ) {
    throw new HttpError(
      400,
      "You can only delete a message for everyone within 2 days.",
    );
  }

  const asset =
    message.type === "audio" && message.audio
      ? { publicId: message.audio.publicId, resourceType: "video" as const }
      : message.type === "image" && message.image
        ? { publicId: message.image.publicId, resourceType: "image" as const }
        : null;

  // soft delete: the row stays so ordering and pagination cursors keep working
  const deleted = await Message.findOneAndUpdate(
    { _id: messageId },
    {
      $set: { deletedAt: new Date() },
      $unset: { text: 1, audio: 1, image: 1 },
    },
    { new: true },
  );

  if (asset) void destroyAsset(asset.publicId, asset.resourceType);
  return deleted ? toMessageItem(deleted) : null;
};
