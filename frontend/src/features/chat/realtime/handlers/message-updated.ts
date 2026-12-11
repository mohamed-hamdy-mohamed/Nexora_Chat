import type { MessageItem } from "../../types";
import { invalidateConversations } from "../../lib/conversation-cache";
import { updateMessageInCache } from "../../lib/message-cache";
import type { RealtimeContext } from "../register-handlers";

export function createMessageUpdatedHandler({
  queryClient,
  userId,
}: RealtimeContext) {
  return (message: MessageItem) => {
    if (!message?.conversationId || !message.id) return;

    updateMessageInCache(queryClient, userId, message.conversationId, message);
    invalidateConversations(queryClient, userId);
  };
}
