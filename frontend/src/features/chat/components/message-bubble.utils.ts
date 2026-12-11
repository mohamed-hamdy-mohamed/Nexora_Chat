import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { messageQueryKeys } from "../constants/message-query-keys";
import type { MessageItem, MessageListResponse } from "../types";

export function withinWindow(iso: string, windowMs: number) {
  const sentAt = Date.parse(iso);
  return Number.isFinite(sentAt) && Date.now() - sentAt <= windowMs;
}

export function deletedMessageItem(message: MessageItem): MessageItem {
  switch (message.type) {
    case "text":
      return { ...message, text: "", audio: null, image: null, deleted: true };
    case "audio":
      return { ...message, text: "", audio: null, image: null, deleted: true };
    case "image":
      return { ...message, text: "", audio: null, image: null, deleted: true };
    case "system":
      return message;
  }
}

export function cachedMessage(
  queryClient: QueryClient,
  userId: string,
  conversationId: string,
  messageId: string,
) {
  const data = queryClient.getQueryData<InfiniteData<MessageListResponse>>(
    messageQueryKeys.conversation(userId, conversationId),
  );
  return data?.pages
    .flatMap((page) => page.messages)
    .find((item) => item.id === messageId);
}
