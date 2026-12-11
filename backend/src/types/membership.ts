import { Types } from "mongoose";

export type MembershipRole = "admin" | "member";
export type MembershipStatus = "active" | "left" | "removed";

export type IMemberShip = {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: MembershipRole;
  status: MembershipStatus;
  leftAt: Date;
  lastReadMessageId: Types.ObjectId;
  lastVisibleMessageId: Types.ObjectId;
  hidden?: boolean;
  clearedBeforeMessageId: Types.ObjectId;
};
