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
    type: {
      type: String,
      enum: ["text", "audio", "image", "system"],
      default: "text",
    },
    text: {
      type: String,
      trim: true,
      maxlength: 2000,
      required: function (this: { type: string }) {
        return this.type === "text" || this.type === "system";
      },
    },
    audio: {
      type: new Schema(
        {
          url: { type: String, required: true },
          publicId: { type: String, required: true },
          durationSec: { type: Number, required: true, min: 0.5, max: 300 },
        },
        { _id: false },
      ),
    },
    image: {
      type: new Schema(
        {
          url: { type: String, required: true },
          publicId: { type: String, required: true },
          width: { type: Number, required: true, min: 1 },
          height: { type: Number, required: true, min: 1 },
        },
        { _id: false },
      ),
    },
    editedAt: { type: Date },
    deletedAt: { type: Date },
    // default undefined: do not store an empty array on every message
    hiddenFor: { type: [Schema.Types.ObjectId], default: undefined },
    replyTo: { type: Schema.Types.ObjectId, ref: "Message" },
    forwarded: { type: Boolean },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, _id: -1 });

export default mongoose.model<IMessage>("Message", messageSchema);
