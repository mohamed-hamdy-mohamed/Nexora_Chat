import { Types } from "mongoose";

export type MessageType = "text" | "audio" | "image" | "system";
export type MessageAudio = {
  url: string;
  publicId: string;
  durationSec: number;
};

export type SendPayload =
  | { type: "text"; text: string }
  | { type: "audio"; audio: MessageAudio }
  | { type: "image"; image: MessageImage; text?: string };

export type MessageImage = {
  url: string;
  publicId: string;
  width: number;
  height: number;
};

export type IMessage = {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  text?: string;
  audio?: MessageAudio;
  image?: MessageImage;
  editedAt?: Date;
  deletedAt?: Date;
  hiddenFor?: Types.ObjectId[];
  createdAt: Date;
};

export type MessageItem = {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  text: string;
  audio: { url: string; durationSec: number } | null;
  image: { url: string; width: number; height: number } | null;
  editedAt?: string;
  deleted?: boolean;
  hiddenFor?: Types.ObjectId[];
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
    }
  | { type: "image"; image: MessageImage };

export type MessageLike = IMessage & { _id: Types.ObjectId };

export type PreviewMessage = {
  _id: Types.ObjectId;
  type: MessageType;
  text?: string;
  deletedAt?: Date;
  hiddenFor?: Types.ObjectId[];
};
