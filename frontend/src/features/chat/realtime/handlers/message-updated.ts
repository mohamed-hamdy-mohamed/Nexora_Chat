import type { MessageItem } from "../../types";
import { invalidateConversations } from "../../lib/conversation-cache";
import { patchRepliesTo, updateMessageInCache } from "../../lib/message-cache";
import type { RealtimeContext } from "../register-handlers";

export function createMessageUpdatedHandler({
  queryClient,
  userId,
}: RealtimeContext) {
  return (message: MessageItem) => {
    if (!message?.conversationId || !message.id) return;

    updateMessageInCache(queryClient, userId, message.conversationId, message);
    patchRepliesTo(queryClient, userId, message.id, {
      snippet:
        message.deleted || message.type === "audio" || message.type === "system"
          ? ""
          : message.text.slice(0, 100),
      deleted: message.deleted === true,
    });
    invalidateConversations(queryClient, userId);
  };
}
