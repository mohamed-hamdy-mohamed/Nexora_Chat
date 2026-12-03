import { useInfiniteQuery } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { listMessages } from "../api";
import { messageQueryKeys } from "../constants/message-query-keys";
import type { ChatMessage, MessageItem } from "../types";

function toChatMessage(
  message: MessageItem,
  currentUserId?: string,
): ChatMessage {
  return {
    id: message.id,
    conversationId: message.conversationId,
    direction: message.senderId === currentUserId ? "outgoing" : "incoming",
    type: message.type === "audio" ? "audio" : "text",
    body: message.text,
    audio: message.type === "audio" ? (message.audio ?? null) : null,
    sentAt: message.createdAt,
    senderId: message.senderId,
  };
}

export function useMessages(conversationId?: string) {
  const { data: me } = useMe();
  const userId = me?.id ?? "";
  const query = useInfiniteQuery({
    queryKey: messageQueryKeys.conversation(userId, conversationId ?? ""),
    queryFn: ({ pageParam, signal }) =>
      listMessages(conversationId as string, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(me?.id && conversationId),
    retry: false,
  });

  const messages = query.data
    ? [...query.data.pages]
        .reverse()
        .flatMap((page) => page.messages)
        .map((message) => toChatMessage(message, me?.id))
    : [];

  return { ...query, messages };
}
