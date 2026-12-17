import MemberShip from "../models/member.model.js";
import Conversation from "../models/conversation.model.js";
import HttpError from "./httpError.js";
import { Types } from "mongoose";
import Message from "../models/message.model.js";

// Active members only: every write action and realtime delivery goes through this.
export const getMemberShip = (conversationId: string, userId: string) => {
  return MemberShip.findOne({
    conversationId,
    userId,
    status: "active",
  }).lean();
};

// Any status: used ONLY to let a former member read what he could see.
export const getMemberShipAnyStatus = (
  conversationId: string,
  userId: string,
) => MemberShip.findOne({ conversationId, userId }).lean();

export const assertMember = async (conversationId: string, userId: string) => {
  const memberShip = await getMemberShip(conversationId, userId);
  if (!memberShip) {
    throw new HttpError(403, "You are not a member of this conversation.");
  }
  return memberShip;
};

// Membership of the user in a GROUP. 404 if not a member (hides the group), 400 if the chat is direct.

export const requireGroupMember = async (
  conversationId: string,
  userId: string,
) => {
  const membership = await getMemberShip(conversationId, userId);

  const conversation = membership
    ? await Conversation.findById(conversationId)
        .select("type createdBy")
        .lean()
    : null;

  if (!membership || !conversation) {
    throw new HttpError(404, "Conversation not found.");
  }
  if (conversation.type !== "group") {
    throw new HttpError(400, "This action is only for groups.");
  }
  return { membership, conversation };
};

export const assertGroupAdmin = async (
  conversationId: string,
  userId: string,
) => {
  const result = await requireGroupMember(conversationId, userId);

  if (result.membership.role !== "admin") {
    throw new HttpError(403, "Only group admins can do this.");
  }
  return result;
};

// Only the creator can change or remove the creator.
export const assertNotOwner = (
  conversation: { createdBy: Types.ObjectId },
  actorId: string,
  targetUserId: string,
) => {
  if (
    conversation.createdBy.toString() === targetUserId &&
    actorId !== targetUserId
  ) {
    throw new HttpError(403, "Only the group creator can do this.");
  }
};

// freezes what a former member can still read
export const freezeHistory = (
  conversationId: string,
  userId: string,
  lastVisibleMessageId: string,
) => MemberShip.updateOne({ conversationId, userId }, { lastVisibleMessageId });

// Assert Reply Message

export const assertCanReplyTo = async (
  conversationId: string,
  replyToId: string,
) => {
  const original = await Message.findOne({
    _id: replyToId,
    conversationId,
  })
    .select("type deletedAt")
    .lean();

  if (!original || original.deletedAt || original.type === "system") {
    throw new HttpError(400, "You cannot reply to this message.");
  }
};
