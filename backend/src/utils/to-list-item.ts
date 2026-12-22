export type ListItemExtras = {
  preview?: string | null;
  membershipStatus?: MembershipStatus;
  unreadCount?: number;
};
import {
  ConversationLike,
  ConversationListItem,
  ConversationUser,
} from "../types/conversation.js";
import { MembershipStatus } from "../types/membership.js";

export const toListItem = (
  conversation: ConversationLike,
  anotherUser: ConversationUser | null,
  extras: ListItemExtras = {},
): ConversationListItem => ({
  id: conversation._id.toString(),
  type: conversation.type,
  name: conversation.name ?? null,
  avatarUrl: conversation.avatarUrl ?? null,
  anotherUser,
  lastMessageAt: conversation.lastMessageAt?.toISOString() ?? null,
  createdAt: conversation.createdAt.toISOString(),

  lastMessagePreview: extras.preview ?? null,
  memberShipStatus: extras.membershipStatus ?? "active",
  unreadCount: extras.unreadCount ?? 0,
});
