import mongoose, { Types } from "mongoose";
import { ConversationType, IConversation } from "../types/conversation.js";

const Schema = mongoose.Schema;

export const CONVERSATION_TYPES: ConversationType[] = ["direct", "group"];

const conversationSchema = new Schema<IConversation>(
  {
    type: { type: String, enum: CONVERSATION_TYPES, required: true },
    name: { type: String, trim: true, maxLength: 50 },
    avatarUrl: { type: String, ref: "User" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    directKey: { type: String },
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message" },
    lastMessageAt: { type: Date },
  },
  { timestamps: true },
);

conversationSchema.index(
  { directKey: 1 },
  {
    unique: true,
    partialFilterExpression: { directKey: { $type: "string" } },
  },
);

export default mongoose.model<IConversation>(
  "Conversation",
  conversationSchema,
);
