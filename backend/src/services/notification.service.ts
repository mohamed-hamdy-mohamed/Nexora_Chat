import Conversation from "../models/conversation.model.js";
import MemberShip from "../models/member.model.js";
import User from "../models/user.model.js";
import { isUserViewing } from "../socket/emit.js";
import { MessageItem } from "../types/message.js";
import { sendPushToUser } from "./push.service.js";

const BODY_LENGTH = 90;

const bodyOf = (message: MessageItem) => {
  if (message.type === "audio") return "🎤 Voice message";
  if (message.type === "image")
    return message.text ? `📷 ${message.text}` : "📷 Photo";

  return message.text?.slice(0, BODY_LENGTH);
};

// Pushes a new message to every active member who is not looking at the app right now.
export const notifyNewMessage = async (
  conversationId: string,
  message: MessageItem,
) => {
  try {
    if (message.type === "system" || message.deleted) return;

    const [conversation, members, sender] = await Promise.all([
      Conversation.findById(conversationId).select("type name").lean(),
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

    const senderName = sender?.username ?? "SomeOne";
    const isGroup = conversation.type === "group";

    const payload = {
      title: isGroup ? (conversation.name ?? "Group") : senderName,
      body: isGroup ? `${senderName}: ${bodyOf(message)}` : bodyOf(message),
      conversationId,
      url: `/conversations/${encodeURIComponent(conversationId)}`,
      tag: conversationId,
    };

    await Promise.all(
      members.map(async (member) => {
        const userId = member.userId.toString();
        if (await isUserViewing(userId)) return;
        await sendPushToUser(userId, payload);
      }),
    );
  } catch (error: any) {
    console.error("Could not notify:", error.message);
  }
};
