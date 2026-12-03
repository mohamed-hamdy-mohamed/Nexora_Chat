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
    type: { type: String, enum: ["text", "audio", "system"], default: "text" },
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

    // system: {
    //   type: new Schema(
    //     {
    //       action: {
    //         type: String,
    //         enum: [
    //           "member_added",
    //           "member_removed",
    //           "member_left",
    //           "member_role_updated",
    //           "group_renamed",
    //         ],
    //         required: true,
    //       },
    //       actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    //       actorName: {
    //         type: String,
    //         required: true,
    //         trim: true,
    //       },
    //       targetId: { type: Schema.Types.ObjectId, ref: "User" },
    //       targetName: {
    //         type: String,
    //       },
    //       oldName: { type: String },
    //       newName: { type: String },
    //       oldRole: { type: String, enum: ["admin", "member"] },
    //       newRole: { type: String, enum: ["admin", "member"] },
    //     },
    //     { _id: false },
    //   ),
    // },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, _id: -1 });

export default mongoose.model<IMessage>("Message", messageSchema);
