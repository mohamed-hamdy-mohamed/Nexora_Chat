import { apiClient } from "@/lib/api-client";
import type { ConversationListItem, MembershipStatus } from "../types";

type ConversationWire = Omit<ConversationListItem, "membershipStatus"> & {
  memberShipStatus?: MembershipStatus;
  membershipStatus?: MembershipStatus;
};

type ConversationResponse = {
  conversation: ConversationWire;
};

type ConversationListResponse = {
  conversations: ConversationWire[];
};

function normalizeConversation(
  conversation: ConversationWire,
): ConversationListItem {
  const { memberShipStatus, membershipStatus, ...rest } = conversation;
  return {
    ...rest,
    membershipStatus: membershipStatus ?? memberShipStatus ?? "active",
  };
}

export async function listConversations(signal?: AbortSignal) {
  const { data } = await apiClient.get<ConversationListResponse>(
    "/conversations",
    { signal },
  );

  return data.conversations.map(normalizeConversation);
}

export async function getConversation(
  conversationId: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ConversationResponse>(
    `/conversations/${encodeURIComponent(conversationId)}`,
    { signal },
  );

  return normalizeConversation(data.conversation);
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

  return normalizeConversation(data.conversation);
}

export async function createGroupConversation(
  name: string,
  memberIds: string[],
) {
  const { data } = await apiClient.post<ConversationResponse>(
    "/conversations/group",
    { name, memberIds },
  );

  return normalizeConversation(data.conversation);
}

export async function addConversationMembers(
  conversationId: string,
  userIds: string[],
) {
  await apiClient.post(
    `/conversations/${encodeURIComponent(conversationId)}/members`,
    { userIds },
  );
}

export async function removeConversationMember(
  conversationId: string,
  userId: string,
) {
  await apiClient.delete(
    `/conversations/${encodeURIComponent(conversationId)}/members/${encodeURIComponent(userId)}`,
  );
}

export async function leaveConversation(conversationId: string) {
  await apiClient.post(
    `/conversations/${encodeURIComponent(conversationId)}/leave`,
  );
}

export async function updateConversationMemberRole(
  conversationId: string,
  userId: string,
  role: "admin" | "member",
) {
  await apiClient.patch(
    `/conversations/${encodeURIComponent(conversationId)}/members/${encodeURIComponent(userId)}/role`,
    { role },
  );
}

export async function updateGroupConversationName(
  conversationId: string,
  name: string,
) {
  await apiClient.patch(
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      name,
    },
  );
}

export async function deleteGroupConversation(conversationId: string) {
  await apiClient.delete(
    `/conversations/${encodeURIComponent(conversationId)}`,
  );
}

export async function deleteMyMembership(conversationId: string) {
  await apiClient.delete(
    `/conversations/${encodeURIComponent(conversationId)}/membership`,
  );
}

export async function clearConversation(conversationId: string, hide = false) {
  await apiClient.post(
    `/conversations/${encodeURIComponent(conversationId)}/clear`,
    { hide },
  );
}
