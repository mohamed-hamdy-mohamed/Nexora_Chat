import type { InfiniteData } from "@tanstack/react-query";
import type { MessageItem, MessageListResponse } from "../../types";
import { messageQueryKeys } from "../../constants/message-query-keys";
import {
  bumpConversation,
  invalidateConversations,
} from "../../lib/conversation-cache";
import { addMessageToCache } from "../../lib/message-cache";
import { incrementUnread } from "../unread-store";
import type { RealtimeContext } from "../register-handlers";

export function createNewMessageHandler({
  queryClient,
  userId,
  getActiveConversationId,
}: RealtimeContext) {
  return (message: MessageItem) => {
    const activeId = getActiveConversationId();
    const messageKey = messageQueryKeys.conversation(message.conversationId);
    const cachedMessages =
      queryClient.getQueryData<InfiniteData<MessageListResponse>>(messageKey);
    if (cachedMessages) {
      addMessageToCache(queryClient, message.conversationId, message);
    }

    if (
      !bumpConversation(
        queryClient,
        message.conversationId,
        message.createdAt,
        message.text,
      )
    ) {
      invalidateConversations(queryClient);
    }

    if (message.senderId !== userId && message.conversationId !== activeId) {
      incrementUnread(message.conversationId);
    }
  };
}
