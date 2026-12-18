import type { InfiniteData } from "@tanstack/react-query";
import type { MessageItem, MessageListResponse } from "../../types";
import { messageQueryKeys } from "../../constants/message-query-keys";
import {
  bumpConversation,
  invalidateConversations,
  incrementUnread,
} from "../../lib/conversation-cache";
import { addMessageToCache } from "../../lib/message-cache";
import type { RealtimeContext } from "../register-handlers";
import { playNotificationPing } from "@/features/notifications/use-push-notifications";

export function createNewMessageHandler({
  queryClient,
  userId,
  getActiveConversationId,
}: RealtimeContext) {
  return (message: MessageItem) => {
    const activeId = getActiveConversationId();
    const messageKey = messageQueryKeys.conversation(
      userId,
      message.conversationId,
    );
    const cachedMessages =
      queryClient.getQueryData<InfiniteData<MessageListResponse>>(messageKey);
    if (cachedMessages) {
      addMessageToCache(queryClient, userId, message.conversationId, message);
    }

    if (
      !bumpConversation(
        queryClient,
        userId,
        message.conversationId,
        message.createdAt,
        message.type === "audio"
          ? "🎤 Voice message"
          : message.type === "image"
            ? "📷 Photo"
            : message.text,
      )
    ) {
      invalidateConversations(queryClient, userId);
    } else if (
      message.type !== "system" &&
      message.senderId !== userId &&
      message.conversationId !== activeId
    ) {
      incrementUnread(queryClient, message.conversationId);
    }

    if (
      message.type !== "system" &&
      message.senderId !== userId &&
      (document.visibilityState !== "visible" ||
        message.conversationId !== activeId)
    ) {
      playNotificationPing();
    }
  };
}
