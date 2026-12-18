import { Types } from "mongoose";
import Conversation from "../models/conversation.model.js";
import MemberShip from "../models/member.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { isUserViewing } from "../socket/emit.js";
import { MessageItem } from "../types/message.js";
import { PushPayload } from "../types/push.js";
import { sendPushToUser } from "./push.service.js";

const BODY_LENGTH = 90;

const bodyOf = (message: MessageItem) => {
  if (message.type === "audio") return "🎤 Voice message";
  if (message.type === "image")
    return message.text ? `📷 ${message.text}` : "📷 Photo";

  return (message.text ?? "").slice(0, BODY_LENGTH);
};

const laterId = (a?: Types.ObjectId | null, b?: Types.ObjectId | null) =>
  a && b ? (a.toString() > b.toString() ? a : b) : (a ?? b ?? undefined);

// Unread total for the app badge. Matches the conversation list: active,
// visible chats, and messages after the read or cleared cursor.
const countUnread = async (userId: string) => {
  const memberships = await MemberShip.find({
    userId,
    status: "active",
    hidden: { $ne: true },
  })
    .select("conversationId lastReadMessageId clearedBeforeMessageId")
    .lean();

  const unreadConditions = memberships.map((membership) => {
    const lowerBound = laterId(
      membership.lastReadMessageId,
      membership.clearedBeforeMessageId,
    );

    return {
      conversationId: membership.conversationId,
      ...(lowerBound ? { _id: { $gt: lowerBound } } : {}),
    };
  });

  if (unreadConditions.length === 0) return 0;

  const me = new Types.ObjectId(userId);
  const [row] = await Message.aggregate<{ count: number }>([
    {
      $match: {
        senderId: { $ne: me },
        type: { $ne: "system" },
        deletedAt: { $exists: false },
        hiddenFor: { $ne: me },
        $or: unreadConditions,
      },
    },
    { $count: "count" },
  ]);

  return row?.count ?? 0;
};

// Pushes a new message to every active member who is not looking at the app right now.
export const notifyNewMessage = async (
  conversationId: string,
  message: MessageItem,
) => {
  try {
    if (message.type === "system" || message.deleted) return;

    const [conversation, members, sender] = await Promise.all([
      Conversation.findById(conversationId).select("_id").lean(),
      MemberShip.find({
        conversationId,
        status: "active",
        userId: { $ne: message.senderId },
      })
        .select("userId")
        .lean(),

      User.findById(message.senderId).select("username").lean(),
    ]);
    if (!conversation) return;

    const senderName = sender?.username?.trim() || "Someone";
    const content = bodyOf(message);
    const sentAt = Date.parse(message.createdAt);
    const payload: Omit<PushPayload, "badgeCount"> = {
      title: "Nexora",
      senderName,
      message: content,
      body: content ? `${senderName}\n${content}` : senderName,
      timestamp: Number.isFinite(sentAt) ? sentAt : Date.now(),
      conversationId,
      url: `/conversations/${encodeURIComponent(conversationId)}`,
      tag: conversationId,
    };

    await Promise.all(
      members.map(async (member) => {
        const userId = member.userId.toString();
        if (await isUserViewing(userId)) return;

        let badgeCount: number | undefined;
        try {
          badgeCount = await countUnread(userId);
        } catch (error: any) {
          console.error("Could not count unread:", error.message);
        }

        await sendPushToUser(userId, {
          ...payload,
          ...(badgeCount === undefined ? {} : { badgeCount }),
        });
      }),
    );
  } catch (error: any) {
    console.error("Could not notify:", error.message);
  }
};
