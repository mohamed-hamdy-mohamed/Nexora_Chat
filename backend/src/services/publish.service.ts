import { emitToConversation } from "../socket/emit.js";
import { MessageItem } from "../types/message.js";
import { notifyNewMessage } from "./notification.service.js";

export const publishNewMessage = async (
  conversationId: string,
  message: MessageItem,
) => {
  emitToConversation(conversationId, "newMessage", message);
  void notifyNewMessage(conversationId, message);
};
