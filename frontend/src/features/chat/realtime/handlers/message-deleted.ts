import type { MessageItem } from "../../types";
import { invalidateConversations } from "../../lib/conversation-cache";
import {
  patchRepliesTo,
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
    } else if (scope === "everyone") {
      if (message) {
        updateMessageInCache(queryClient, userId, conversationId, message);
      }
      patchRepliesTo(queryClient, userId, messageId, {
        snippet: "",
        deleted: true,
      });
    }

    invalidateConversations(queryClient, userId);
  };
}
