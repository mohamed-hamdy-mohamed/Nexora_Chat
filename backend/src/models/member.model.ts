import mongoose, { Types } from "mongoose";
import { IMemberShip } from "../types/membership.js";
import { MembershipRole } from "../types/membership.js";

const Schema = mongoose.Schema;

const MEMBERSHIP_ROLES: MembershipRole[] = ["admin", "member"];

const memberShipSchema = new Schema(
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
    lastReadMessageId: { type: Schema.Types.ObjectId, ref: "Message" },
  },
  { timestamps: true },
);

memberShipSchema.index({ conversationId: 1, userId: 1 }, { unique: true });
memberShipSchema.index({ userId: 1 });

export default mongoose.model<IMemberShip>("MemberShip", memberShipSchema);
