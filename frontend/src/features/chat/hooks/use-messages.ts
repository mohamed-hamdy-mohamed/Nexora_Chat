import { useInfiniteQuery } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { listMessages } from "../api";
import { messageQueryKeys } from "../constants/message-query-keys";
import type { ChatMessage, MessageItem } from "../types";

function toChatMessage(
  message: MessageItem,
  currentUserId?: string,
): ChatMessage {
  const fields: Omit<ChatMessage, "type" | "audio" | "image"> = {
    id: message.id,
    conversationId: message.conversationId,
    direction: message.senderId === currentUserId ? "outgoing" : "incoming",
    body: message.text,
    sentAt: message.createdAt,
    senderId: message.senderId,
  };

  switch (message.type) {
    case "text":
      return { ...fields, type: "text", audio: null, image: null };
    case "audio":
      return {
        ...fields,
        type: "audio",
        audio: message.audio ?? null,
        image: null,
      };
    case "image":
      return {
        ...fields,
        type: "image",
        audio: null,
        image: message.image ?? null,
      };
    case "system":
      return { ...fields, type: "system", audio: null, image: null };
  }

  const exhaustiveCheck: never = message;
  return exhaustiveCheck;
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
