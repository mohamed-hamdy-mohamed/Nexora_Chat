import mongoose, { HydratedDocument } from "mongoose";
import MemberShip from "../models/member.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import { assertGroupAdmin, requireGroupMember } from "../utils/memberShip.js";
import HttpError from "../utils/httpError.js";
import User from "../models/user.model.js";
import { MessageItem } from "../types/message.js";
import { createSystemMessage } from "../utils/system-message.js";
import {
  createAvatarUploadSignature,
  groupAvatarPublicId,
} from "./upload.service.js";
import { assertValidAvatar } from "../utils/assert-image.js";

const MAX_GROUP_MEMBERS = 50;

const usernamesOf = async (ids: string[]) =>
  (
    await User.find({ _id: { $in: ids } })
      .select("username")
      .lean()
  ).map((u) => u.username);

const joinNames = (names: string[]) =>
  names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const announce = async (
  conversationId: string,
  actorId: string,
  describe: (actor: string) => string,
) => {
  const [actor] = await usernamesOf([actorId]);
  return createSystemMessage(
    conversationId,
    actorId,
    describe(actor ?? "Someone"),
  );
};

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

// Add Members to Group
export const addMembers = async (
  conversationId: string,
  currentUserId: string,
  userIds: string[],
) => {
  // 1. Check admin permission
  await assertGroupAdmin(conversationId, currentUserId);

  // 2. Get current group members
  const current = await MemberShip.find({ conversationId })
    .select("userId")
    .lean();
  const currentIds = current.map((m) => m.userId.toString());

  // 3. Get only new unique members
  const newIds = [...new Set(userIds)].filter((id) => !currentIds.includes(id));
  if (newIds.length === 0) {
    throw new HttpError(400, "These users are already members.");
  }

  // 4. Check group members limit
  if (currentIds.length + newIds.length > MAX_GROUP_MEMBERS) {
    throw new HttpError(
      400,
      `A group can have at most ${MAX_GROUP_MEMBERS} members.`,
    );
  }

  // 5. Check users existence
  const usersExists = await User.countDocuments({ _id: { $in: newIds } });
  if (usersExists !== newIds.length) {
    throw new HttpError(404, "One or more users were not found.");
  }

  // 6. Add members
  await MemberShip.insertMany(
    newIds.map((userId) => ({
      conversationId,
      userId,
      role: "member" as const,
    })),
  );
  const addedNames = joinNames(await usernamesOf(newIds));

  return announce(
    conversationId,
    currentUserId,
    (actor) => `${actor} added ${addedNames}`,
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

  const target = await User.findById(targetUserId).select("username").lean();
  if (!target) {
    throw new HttpError(404, "User not found.");
  }

  const result = await MemberShip.deleteOne({
    conversationId,
    userId: targetUserId,
  });
  if (result.deletedCount === 0) throw new HttpError(404, "Member not found.");
  return announce(
    conversationId,
    currentUserId,
    (actor) => `${actor} removed ${target.username}`,
  );
};

// Leave From Group
export const leaveGroup = async (
  conversationId: string,
  userId: string,
): Promise<MessageItem | null> => {
  // 1. Check Membership
  const membership = await requireGroupMember(conversationId, userId);

  await MemberShip.deleteOne({ conversationId, userId });

  const remainingMembers = await MemberShip.countDocuments({ conversationId });

  // nobody left: remove the empty group
  if (remainingMembers === 0) {
    await deleteConversationData(conversationId);
    return null;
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

  return announce(conversationId, userId, (actor) => `${actor} left`);
};

// set Member Role To Admin Role
export const setMemberRole = async (
  conversationId: string,
  currentUserId: string,
  targetUserId: string,
  role: "admin" | "member",
): Promise<MessageItem | null> => {
  await assertGroupAdmin(conversationId, currentUserId);

  const target = await MemberShip.findOne({
    conversationId,
    userId: targetUserId,
  }).lean();

  const targetUserByName = await User.findById(targetUserId);

  if (!target) throw new HttpError(404, "Member not found.");
  if (target.role === role) return null;

  const existingAdmin = await MemberShip.countDocuments({
    conversationId,
    role: "admin",
  });
  // a group always keeps at least one admin
  if (role === "member" && existingAdmin <= 1) {
    throw new HttpError(400, "A group needs at least one admin.");
  }

  await MemberShip.updateOne({ _id: target._id }, { role });
  return announce(conversationId, currentUserId, (actor) =>
    role === "admin"
      ? `${actor} changed ${targetUserByName!.username} to admin`
      : `${actor} removed ${targetUserByName!.username} from admin`,
  );
};

// Rename Group
export const renameGroup = async (
  conversationId: string,
  currentUserId: string,
  name: string,
): Promise<MessageItem | null> => {
  await assertGroupAdmin(conversationId, currentUserId);

  const conversation = await Conversation.findById(conversationId)
    .select("name")
    .lean();

  if (!conversation) {
    throw new HttpError(404, "Conversation not found.");
  }
  if (conversation.name === name) return null;

  await Conversation.updateOne({ _id: conversationId }, { name });
  return announce(
    conversationId,
    currentUserId,
    (actor) => `${actor} renamed the group to "${name}"`,
  );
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

// create Group Avatar

export const createGroupAvatarSignature = async (
  conversationId: string,
  userId: string,
) => {
  await assertGroupAdmin(conversationId, userId);
  return createAvatarUploadSignature(groupAvatarPublicId(conversationId));
};

// setGroupAvatar
export const setGroupAvatar = async (
  conversationId: string,
  userId: string,
  avatar: { url: string; publicId: string },
) => {
  await assertGroupAdmin(conversationId, userId);

  assertValidAvatar(groupAvatarPublicId(conversationId), avatar);

  await Conversation.updateOne(
    { _id: conversationId },
    { avatarUrl: avatar.url },
  );

  return announce(
    conversationId,
    userId,
    (actor) => `${actor} changed the group photo`,
  );
};

// clearGroupAvatar
export const clearGroupAvatar = async (
  conversationId: string,
  userId: string,
) => {
  await assertGroupAdmin(conversationId, userId);

  await Conversation.updateOne(
    { _id: conversationId },
    { $unset: { avatarUrl: "" } },
  );

  return announce(
    conversationId,
    userId,
    (actor) => `${actor} removed the group photo`,
  );
};
