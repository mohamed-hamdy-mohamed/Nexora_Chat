import { Types } from "mongoose";

export type IMessage = {
  text: string;
  senderId: Types.ObjectId;
  conversationId: Types.ObjectId;
  createdAt: Date;
};

export type MessageItem = {
  id: string;
  text: string;
  senderId: string;
  conversationId: string;
  createdAt: string;
};

export type MessageLike = IMessage & { _id: Types.ObjectId };
