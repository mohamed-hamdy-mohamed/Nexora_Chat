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
