import mongoose from "mongoose";
import MemberShip from "../models/member.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import { assertGroupAdmin, requireGroupMember } from "../utils/memberShip.js";
import HttpError from "../utils/httpError.js";
import User from "../models/user.model.js";

const MAX_GROUP_MEMBERS = 50;

// Deletes a conversation with its messages and memberships, all or nothing.

export const deleteConversationData = async (conversationId: string) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await Message.deleteMany({ conversationId }, { session });
      await MemberShip.deleteMany({ conversationId }, { session });
      await Conversation.deleteOne({ _id: conversationId }, { session });
    });
  } finally {
    await session.endSession();
  }
};

// Add Members Sto Group
export const addMembers = async (
  conversationId: string,
  currentUserId: string,
  userIds: string[],
) => {
  await assertGroupAdmin(conversationId, currentUserId);

  const current = await MemberShip.find({ conversationId })
    .select("userId")
    .lean();
  const currentIds = current.map((m) => m.userId.toString());

  const newIds = [...new Set(userIds)].filter((id) => !currentIds.includes(id));
  if (newIds.length === 0) {
    throw new HttpError(400, "These users are already members.");
  }

  if (currentIds.length + newIds.length > MAX_GROUP_MEMBERS) {
    throw new HttpError(
      400,
      `A group can have at most ${MAX_GROUP_MEMBERS} members.`,
    );
  }

  const usersExists = await User.countDocuments({ _id: { $in: newIds } });
  if (usersExists !== newIds.length) {
    throw new HttpError(404, "One or more users were not found.");
  }

  await MemberShip.insertMany(
    newIds.map((userId) => ({
      conversationId,
      userId,
      role: "member" as const,
    })),
  );
};

// Remove Members From Group

export const removeMembers = async (
  conversationId: string,
  currentUserId: string, // Me as Admin Of The Group
  targetUserId: string, // Target User Can Admin Remove It
) => {
  await assertGroupAdmin(conversationId, currentUserId);

  // If CurrentUserId = "admin" === TargetUser admin can not remove himSelf need to leave the Group
  if (currentUserId === targetUserId)
    throw new HttpError(400, "Use leave to exit the group.");

  const result = await MemberShip.deleteOne({
    conversationId,
    userId: targetUserId,
  });
  if (result.deletedCount === 0) throw new HttpError(404, "Member not found.");
};

// Leave From Group
export const leaveGroup = async (conversationId: string, userId: string) => {
  const membership = await requireGroupMember(conversationId, userId);

  await MemberShip.deleteOne({ conversationId, userId });

  const remainingMembers = await MemberShip.countDocuments({ conversationId });

  // nobody left: remove the empty group
  if (remainingMembers === 0) {
    await deleteConversationData(conversationId);
    return;
  }
  // the last admin left: the oldest remaining member becomes admin
  if (
    membership?.role === "admin" &&
    !(await MemberShip.exists({ conversationId, role: "admin" }))
  ) {
    await MemberShip.findOneAndUpdate(
      { conversationId },
      { role: "admin" },
      { sort: { createdAt: 1 } },
    );
  }
};

// set Member Role To Admin Role
export const setMemberRole = async (
  conversationId: string,
  currentUserId: string,
  targetUserId: string,
  role: "admin" | "member",
) => {
  await assertGroupAdmin(conversationId, currentUserId);

  const target = await MemberShip.findOne({
    conversationId,
    userId: targetUserId,
  }).lean();

  if (!target) throw new HttpError(404, "Member not found.");
  if (target.role === role) return;

  const existingAdmin = await MemberShip.countDocuments({
    conversationId,
    role: "admin",
  });
  // a group always keeps at least one admin
  if (role === "member" && existingAdmin <= 1) {
    throw new HttpError(400, "A group needs at least one admin.");
  }

  await MemberShip.updateOne({ _id: target._id }, { role });
};

// Rename Group
export const renameGroup = async (
  conversationId: string,
  currentUserId: string,
  name: string,
) => {
  await assertGroupAdmin(conversationId, currentUserId);

  await Conversation.updateOne({ _id: conversationId }, { name });
};

// Delete Group

export const deleteGroup = async (
  conversationId: string,
  currentUserId: string,
): Promise<string[]> => {
  await assertGroupAdmin(conversationId, currentUserId);

  const members = await MemberShip.find({ conversationId })
    .select("userId")
    .lean();

  await deleteConversationData(conversationId);

  return members.map((m) => m.userId.toString());
};
