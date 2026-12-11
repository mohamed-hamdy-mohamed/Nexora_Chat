import { toMessageItem } from "../services/message.service.js";
import { MessageItem } from "../types/message.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { unhideConversation } from "../services/conversation.service.js";

// System messages ("Mohamed added Ahmed") are created by the server only.
export const createSystemMessage = async (
  conversationId: string,
  actorId: string,
  text: string,
): Promise<MessageItem> => {
  const message = await Message.create({
    conversationId,
    senderId: actorId,
    type: "system",
    text,
  });

  await Conversation.updateOne(
    { _id: conversationId },
    { lastMessage: message._id, lastMessageAt: message.createdAt },
  );
  await unhideConversation(conversationId);
  return toMessageItem(message);
};
