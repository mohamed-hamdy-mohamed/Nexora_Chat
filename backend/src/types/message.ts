import { Types } from "mongoose";

export type MessageType = "text" | "audio";
export type MessageAudio = {
  url: string;
  publicId: string;
  durationSec: number;
};

export type IMessage = {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  text?: string;
  audio?: MessageAudio;
  createdAt: Date;
};

export type MessageItem = {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  text: string;
  audio: { url: string; durationSec: number } | null;
  createdAt: string;
};

export type SendMessagePayload =
  | {
      type?: "text";
      text: string;
    }
  | {
      type: "audio";
      audio: MessageAudio;
    };

export type MessageLike = IMessage & { _id: Types.ObjectId };
