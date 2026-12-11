import type { MessageItem } from "../../types";
import { invalidateConversations } from "../../lib/conversation-cache";
import {
  removeMessageFromCache,
  updateMessageInCache,
} from "../../lib/message-cache";
import type { RealtimeContext } from "../register-handlers";

type MessageDeletedPayload = {
  conversationId: string;
  messageId: string;
  scope: "me" | "everyone";
  message: MessageItem | null;
};

export function createMessageDeletedHandler({
  queryClient,
  userId,
}: RealtimeContext) {
  return ({
    conversationId,
    messageId,
    scope,
    message,
  }: MessageDeletedPayload) => {
    if (!conversationId || !messageId) return;

    if (scope === "me") {
      removeMessageFromCache(queryClient, userId, conversationId, messageId);
    } else if (message) {
      updateMessageInCache(queryClient, userId, conversationId, message);
    }

    invalidateConversations(queryClient, userId);
  };
}
