import mongoose, { HydratedDocument } from "mongoose";
import MemberShip from "../models/member.model.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import { assertGroupAdmin, requireGroupMember } from "../utils/memberShip.js";
import HttpError from "../utils/httpError.js";
import User from "../models/user.model.js";
import {
  IMessage,
  MessageItem,
  SystemAction,
  SystemMessageDetails,
} from "../types/message.js";
import { createSystemMessage } from "./message.service.js";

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

// Posts "<actor> <what happened>" in the group as a system message.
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

// // System Message
// export const createSystemMessage = async (
//   conversationId: string,
//   actorId: string,
//   actorName: string,
//   action: SystemAction,
//   details: SystemMessageDetails = {},
// ): Promise<HydratedDocument<IMessage>> => {
//   const { targetId, targetName, oldName, newName, oldRole, newRole } = details;
//   const text =
//     action === "member_added"
//       ? `${actorName} added ${targetName} to the group`
//       : action === "member_removed"
//         ? `${actorName} removed ${targetName} from the group`
//         : action === "member_left"
//           ? `${actorName} left the group`
//           : action === "group_renamed"
//             ? `${actorName} renamed the ${oldName} group to ${newName}`
//             : `${actorName} changed ${targetName}'s role from ${oldRole} to ${newRole}`;

//   const message = await Message.create({
//     conversationId,
//     senderId: actorId,
//     type: "system",
//     text,
//     system: {
//       action,
//       actorId,
//       actorName,
//       targetId,
//       targetName,
//       oldName,
//       newName,
//       oldRole,
//       newRole,
//     },
//   });
//   await Conversation.findByIdAndUpdate(conversationId, {
//     lastMessage: message._id,
//     lastMessageAt: message.createdAt,
//   });

//   return message;
// };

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

  const users = await User.find({ _id: { $in: newIds } })
    .select("username")
    .lean();

  const actor = await User.findById(currentUserId).select("username").lean();
  if (!actor) {
    throw new HttpError(404, "User not found.");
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

  // const messages = [];

  // for (const user of users) {
  //   const message = await createSystemMessage(
  //     conversationId,
  //     currentUserId,
  //     actor.username,
  //     "member_added",
  //     {
  //       targetId: user._id.toString(),
  //       targetName: user.username,
  //     },
  //   );
  //   messages.push(message);
  // }
  // return messages;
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

  const actor = await User.findById(currentUserId).select("username").lean();
  const target = await User.findById(targetUserId).select("username").lean();
  if (!actor || !target) {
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

  // const message = await createSystemMessage(
  //   conversationId,
  //   currentUserId,
  //   actor.username,
  //   "member_removed",
  //   {
  //     targetId: targetUserId,
  //     targetName: target.username,
  //   },
  // );

  // return message;
};

// Leave From Group
export const leaveGroup = async (
  conversationId: string,
  userId: string,
): Promise<MessageItem | null> => {
  // 1. Check Membership
  const membership = await requireGroupMember(conversationId, userId);

  // 2. Get User
  const user = await User.findById(userId).select("username").lean();
  if (!user) {
    throw new HttpError(404, "User not found.");
  }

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

  // const message = await createSystemMessage(
  //   conversationId,
  //   userId,
  //   user.username,
  //   "member_left",
  // );

  // return message;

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

  const targetUserByName = await User.findById(targetUserId)
    .select("username")
    .lean();

  if (!target) throw new HttpError(404, "Member not found.");
  if (target.role === role) return null;

  const user = await User.findById(currentUserId).select("username").lean();
  if (!user) {
    throw new HttpError(404, "User not found.");
  }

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
      ? `${actor} made ${targetUserByName!.username} an admin`
      : `${actor} removed ${targetUserByName!.username} as admin`,
  );

  // const message = await createSystemMessage(
  //   conversationId,
  //   currentUserId,
  //   user.username,
  //   "member_role_updated",
  //   {
  //     targetId: targetUserId,
  //     targetName: targetUserByName?.username,
  //     oldRole: target.role,
  //     newRole: role,
  //   },
  // );

  // return message;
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

  const user = await User.findById(currentUserId).select("username").lean();

  if (!user) {
    throw new HttpError(404, "User not found.");
  }

  await Conversation.updateOne({ _id: conversationId }, { name });
  // const message = await createSystemMessage(
  //   conversationId,
  //   currentUserId,
  //   user.username,
  //   "group_renamed",
  //   {
  //     oldName: conversation.name,
  //     newName: name,
  //   },
  // );

  // return message;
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
