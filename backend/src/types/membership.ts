import { Types } from "mongoose";

export type MembershipRole = "admin" | "member";

export type IMemberShip = {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: MembershipRole;
  lastReadMessageId: Types.ObjectId;
};
