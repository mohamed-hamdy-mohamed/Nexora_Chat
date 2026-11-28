import mongoose from "mongoose";
import { IMessage } from "../types/message.js";

const Schema = mongoose.Schema;

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, _id: -1 });

export default mongoose.model<IMessage>("Message", messageSchema);
