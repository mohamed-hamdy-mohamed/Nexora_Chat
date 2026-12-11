import { Types } from "mongoose";
import { MembershipStatus } from "./membership.js";

export type ConversationType = "direct" | "group";

export type IConversation = {
  type: ConversationType;
  name?: string;
  avatarUrl?: string;
  createdBy: Types.ObjectId;
  directKey?: string;
  lastMessage?: Types.ObjectId;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type ConversationLike = IConversation & {
  _id: Types.ObjectId;
};

export type ConversationUser = {
  id: string;
  username: string;
  avatarUrl?: string | null;
  isOnline: boolean;
  lastReadMessageId: string | null;
  createdAt: string;
};

export type ConversationMember = {
  id: string;
  username: string;
  avatarUrl?: string | null;
  role: "admin" | "member";
  isOwner: boolean;
  isOnline: boolean;
  lastReadMessageId: string | null;
};

export type ConversationListItem = {
  id: string;
  type: ConversationType;
  name: string | null;
  avatarUrl?: string | null;
  anotherUser: ConversationUser | null;
  lastMessageAt: string | null;
  createdAt: string;
  lastMessagePreview: string | null;
  memberShipStatus: MembershipStatus;
  unreadCount: number;
  members?: ConversationMember[];
};
