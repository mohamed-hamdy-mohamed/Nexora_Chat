import MemberShip from "../models/member.model.js";
import Conversation from "../models/conversation.model.js";
import HttpError from "./httpError.js";

export const getMemberShip = (conversationId: string, userId: string) => {
  return MemberShip.findOne({ conversationId, userId }).lean();
};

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
    ? await Conversation.findById(conversationId).select("type").lean()
    : null;

  if (!membership || !conversation) {
    throw new HttpError(404, "Conversation not found.");
  }
  if (conversation.type !== "group") {
    throw new HttpError(400, "This action is only for groups.");
  }
  return membership;
};

export const assertGroupAdmin = async (
  conversationId: string,
  userId: string,
) => {
  const membership = await requireGroupMember(conversationId, userId);

  if (membership.role !== "admin") {
    throw new HttpError(403, "Only group admins can do this.");
  }
  return membership;
};
