import mongoose from "mongoose";
import MemberShip from "../models/member.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import {
  assertGroupAdmin,
  assertNotOwner,
  freezeHistory,
  requireGroupMember,
} from "../utils/memberShip.js";
import HttpError from "../utils/httpError.js";
import User from "../models/user.model.js";
import { MessageItem } from "../types/message.js";
import {
  createAvatarUploadSignature,
  groupAvatarPublicId,
} from "./upload.service.js";
import { assertValidAvatar } from "../utils/assert-image.js";
import { announce, joinNames, usernamesOf } from "../utils/announce.js";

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

// Add Members to Group
export const addMembers = async (
  conversationId: string,
  currentUserId: string,
  userIds: string[],
) => {
  // 1. Check admin permission
  await assertGroupAdmin(conversationId, currentUserId);

  // 2. Get every row of the group: active members and former ones (left or removed)
  const rows = await MemberShip.find({ conversationId })
    .select("userId status")
    .lean();

  // a row without status is an old active member (before the status field existed)

  const isActive = (row: (typeof rows)[number]) =>
    (row.status ?? "active") === "active";

  const activeIds = rows.filter(isActive).map((row) => row.userId.toString());
  const formerIds = rows
    .filter((row) => !isActive(row))
    .map((row) => row.userId.toString());

  // 3. Get only new unique members
  const newIds = [...new Set(userIds)].filter((id) => !activeIds.includes(id));
  if (newIds.length === 0) {
    throw new HttpError(400, "These users are already members.");
  }

  // 4. Check group members limit
  if (activeIds.length + newIds.length > MAX_GROUP_MEMBERS) {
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

  // 6. Former members come back (they already have a row), the rest get a new row

  const returningIds = newIds.filter((id) => formerIds.includes(id));
  const freshIds = newIds.filter((id) => !formerIds.includes(id));

  try {
    if (returningIds.length > 0) {
      await MemberShip.updateMany(
        { conversationId, userId: { $in: returningIds } },
        {
          status: "active",
          role: "member",
          $unset: { leftAt: 1, lastVisibleMessageId: 1 },
        },
      );
    }

    if (freshIds.length > 0) {
      await MemberShip.insertMany(
        freshIds.map((userId) => ({
          conversationId,
          userId,
          role: "member" as const,
        })),
      );
    }
  } catch (error: any) {
    // two admins added the same person at the same moment
    if (error.code === 11000) {
      throw new HttpError(409, "Some users were already added.");
    }
    throw error;
  }

  // 7. Announce it in the group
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
  const { conversation } = await assertGroupAdmin(
    conversationId,
    currentUserId,
  );
  assertNotOwner(conversation, currentUserId, targetUserId);

  // If CurrentUserId = "admin" === TargetUser admin can not remove himSelf need to leave the Group
  if (currentUserId === targetUserId)
    throw new HttpError(400, "Use leave to exit the group.");

  const target = await User.findById(targetUserId).select("username").lean();
  if (!target) {
    throw new HttpError(404, "User not found.");
  }

  // Mark the member as removed instead of deleting the membership.
  const result = await MemberShip.updateOne(
    {
      conversationId,
      userId: targetUserId,
      status: "active",
    },
    {
      status: "removed",
      leftAt: new Date(),
    },
  );

  if (result.modifiedCount === 0) throw new HttpError(404, "Member not found.");

  const message = await announce(
    conversationId,
    currentUserId,
    (actor) => `${actor} removed ${target.username}`,
  );
  await freezeHistory(conversationId, targetUserId, message.id);

  return message;
};

// Leave From Group
export const leaveGroup = async (
  conversationId: string,
  userId: string,
): Promise<MessageItem | null> => {
  // 1. Check Membership
  const membership = await requireGroupMember(conversationId, userId); // active only

  await MemberShip.updateOne(
    { conversationId, userId },
    { status: "left", leftAt: new Date() },
  );

  // nobody active left: remove the group and every row
  const remainingMembers = await MemberShip.countDocuments({
    conversationId,
    status: "active",
  });

  // nobody left: remove the empty group
  if (remainingMembers === 0) {
    await deleteConversationData(conversationId);
    return null;
  }
  // the last admin left: the oldest Active remaining member becomes admin
  if (
    membership?.membership.role === "admin" &&
    !(await MemberShip.exists({
      conversationId,
      role: "admin",
      status: "active",
    }))
  ) {
    await MemberShip.findOneAndUpdate(
      { conversationId, status: "active" },
      { role: "admin" },
      { sort: { createdAt: 1 } },
    );
  }

  const message = await announce(
    conversationId,
    userId,
    (actor) => `${actor} left`,
  );

  await freezeHistory(conversationId, userId, message.id);
  return message;
};

// set Member Role To Admin Role
export const setMemberRole = async (
  conversationId: string,
  currentUserId: string,
  targetUserId: string,
  role: "admin" | "member",
): Promise<MessageItem | null> => {
  const { conversation } = await assertGroupAdmin(
    conversationId,
    currentUserId,
  );

  assertNotOwner(conversation, currentUserId, targetUserId);

  if (currentUserId === targetUserId) {
    throw new HttpError(400, "You cannot change your own role.");
  }

  const target = await MemberShip.findOne({
    conversationId,
    userId: targetUserId,
    $or: [{ status: "active" }, { status: { $exists: false } }],
  }).lean();

  const targetUserByName = await User.findById(targetUserId);

  if (!target) throw new HttpError(404, "Member not found.");
  if (target.role === role) return null;

  const existingAdmin = await MemberShip.countDocuments({
    conversationId,
    role: "admin",
    $or: [{ status: "active" }, { status: { $exists: false } }],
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
  const { conversation } = await assertGroupAdmin(
    conversationId,
    currentUserId,
  );

  if (conversation.createdBy.toString() !== currentUserId) {
    throw new HttpError(403, "Only the group creator can delete the group.");
  }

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
