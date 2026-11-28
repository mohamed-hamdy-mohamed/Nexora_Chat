import { apiClient } from "@/lib/api-client";
import type { MessageItem, MessageListResponse } from "../types";

export async function listMessages(
  conversationId: string,
  before?: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<MessageListResponse>(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      signal,
      params: before ? { before, limit: 30 } : { limit: 30 },
    },
  );

  return data;
}

export async function sendMessage(conversationId: string, text: string) {
  const { data } = await apiClient.post<{ message: MessageItem }>(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    { text },
  );

  return data.message;
}
