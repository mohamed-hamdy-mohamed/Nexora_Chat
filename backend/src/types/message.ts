import { Types } from "mongoose";

export type MessageType = "text" | "audio" | "image" | "system";

export type MessageAudio = {
  url: string;
  publicId: string;
  durationSec: number;
};

export type MessageImage = {
  url: string;
  publicId: string;
  width: number;
  height: number;
};

export type MessageReply = {
  id: string;
  senderId: string;
  type: MessageType;
  snippet: string; // text or caption cut to 100 characters, empty for voice
  deleted: boolean;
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
  replyTo?: Types.ObjectId | null;
  forwarded: boolean;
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
  replyTo: MessageReply | null;
  forwarded: boolean;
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
  | { type: "image"; image: MessageImage; text?: string };

export type MessageLike = IMessage & { _id: Types.ObjectId };

export type PreviewMessage = {
  _id: Types.ObjectId;
  type: MessageType;
  text?: string;
  deletedAt?: Date;
  hiddenFor?: Types.ObjectId[];
};

export type SendOptions = {
  replyToId?: string;
  forwarded?: boolean;
};
