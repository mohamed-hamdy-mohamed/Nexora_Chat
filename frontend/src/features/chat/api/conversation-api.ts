import { apiClient } from "@/lib/api-client";
import type { ConversationListItem } from "../types";

type ConversationResponse = {
  conversation: ConversationListItem;
};

type ConversationListResponse = {
  conversations: ConversationListItem[];
};

export async function listConversations(signal?: AbortSignal) {
  const { data } = await apiClient.get<ConversationListResponse>(
    "/conversations",
    { signal },
  );

  return data.conversations;
}

export async function getConversation(
  conversationId: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ConversationResponse>(
    `/conversations/${encodeURIComponent(conversationId)}`,
    { signal },
  );

  return data.conversation;
}

export async function markConversationRead(
  conversationId: string,
  messageId: string,
) {
  await apiClient.post(
    `/conversations/${encodeURIComponent(conversationId)}/read`,
    { messageId },
  );
}

export async function startDirectConversation(userId: string) {
  const { data } = await apiClient.post<ConversationResponse>(
    "/conversations/direct",
    { userId },
  );

  return data.conversation;
}

export async function createGroupConversation(
  name: string,
  memberIds: string[],
) {
  const { data } = await apiClient.post<ConversationResponse>(
    "/conversations/group",
    { name, memberIds },
  );

  return data.conversation;
}
