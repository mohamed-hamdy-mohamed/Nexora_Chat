import mongoose from "mongoose";
import { IMemberShip, MembershipStatus } from "../types/membership.js";
import { MembershipRole } from "../types/membership.js";

const Schema = mongoose.Schema;

const MEMBERSHIP_ROLES: MembershipRole[] = ["admin", "member"];
const MEMBERSHIP_STATUSES: MembershipStatus[] = ["active", "left", "removed"];

const memberShipSchema = new Schema<IMemberShip>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: { type: String, enum: MEMBERSHIP_ROLES, default: "member" },
    status: {
      type: String,
      enum: MEMBERSHIP_STATUSES,
      default: "active",
    },
    leftAt: { type: Date },

    lastReadMessageId: { type: Schema.Types.ObjectId, ref: "Message" },
    lastVisibleMessageId: { type: Schema.Types.ObjectId, ref: "Message" },
    hidden: { type: Boolean, deflate: false },
    clearedBeforeMessageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },
  },

  { timestamps: true },
);

memberShipSchema.index({ conversationId: 1, userId: 1 }, { unique: true });
memberShipSchema.index({ userId: 1 });

export default mongoose.model<IMemberShip>("MemberShip", memberShipSchema);
