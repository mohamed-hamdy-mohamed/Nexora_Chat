import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { messageQueryKeys } from "../constants/message-query-keys";
import type { MessageItem, MessageListResponse } from "../types";

export function addMessageToCache(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
  message: MessageItem,
) {
  queryClient.setQueryData<InfiniteData<MessageListResponse>>(
    messageQueryKeys.conversation(currentUserId, conversationId),
    (current) => {
      if (!current) {
        return {
          pages: [{ messages: [message], nextCursor: null }],
          pageParams: [undefined],
        };
      }

      const pages = current.pages.map((page) => ({
        ...page,
        messages: page.messages.filter((item) => item.id !== message.id),
      }));
      const firstPage = pages[0] ?? { messages: [], nextCursor: null };
      pages[0] = {
        ...firstPage,
        messages: [...firstPage.messages, message],
      };

      return { ...current, pages };
    },
  );
}

export function updateMessageInCache(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
  message: MessageItem,
) {
  queryClient.setQueryData<InfiniteData<MessageListResponse>>(
    messageQueryKeys.conversation(currentUserId, conversationId),
    (current) => {
      if (!current) return current;

      let changed = false;
      const pages = current.pages.map((page) => {
        const index = page.messages.findIndex((item) => item.id === message.id);
        if (index === -1) return page;
        changed = true;
        const messages = page.messages.slice();
        messages[index] = message;
        return { ...page, messages };
      });

      return changed ? { ...current, pages } : current;
    },
  );
}

export function removeMessageFromCache(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
  messageId: string,
) {
  queryClient.setQueryData<InfiniteData<MessageListResponse>>(
    messageQueryKeys.conversation(currentUserId, conversationId),
    (current) => {
      if (!current) return current;

      let changed = false;
      const pages = current.pages.map((page) => {
        const messages = page.messages.filter((item) => item.id !== messageId);
        if (messages.length === page.messages.length) return page;
        changed = true;
        return { ...page, messages };
      });

      return changed ? { ...current, pages } : current;
    },
  );
}

export function clearMessagesInCache(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
) {
  queryClient.setQueryData<InfiniteData<MessageListResponse>>(
    messageQueryKeys.conversation(currentUserId, conversationId),
    {
      pages: [{ messages: [], nextCursor: null }],
      pageParams: [undefined],
    },
  );
}
