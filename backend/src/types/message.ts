import { Types } from "mongoose";

export type MessageType = "text" | "audio" | "system";
export type MessageAudio = {
  url: string;
  publicId: string;
  durationSec: number;
};

export type SystemMessageDetails = {
  targetId?: string;
  targetName?: string;
  oldName?: string;
  newName?: string;
  oldRole?: "admin" | "member";
  newRole?: "admin" | "member";
};

export type SystemAction =
  | "member_added"
  | "member_removed"
  | "member_left"
  | "member_role_updated"
  | "group_renamed";

export type SystemTypes = {
  action: SystemAction;
  actorId: Types.ObjectId;
  actorName: string;
  targetId?: Types.ObjectId;
  targetName?: string;
  oldName?: string;
  newName?: string;
  oldRole?: "admin" | "member";
  newRole?: "admin" | "member";
};

export type IMessage = {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  text?: string;
  audio?: MessageAudio;
  system?: SystemTypes;
  createdAt: Date;
};

export type MessageItem = {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  text: string;
  audio: { url: string; durationSec: number } | null;
  system?: SystemTypes;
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
