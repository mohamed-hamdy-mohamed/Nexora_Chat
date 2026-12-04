import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import User from "../models/user.model.js";
import {
  ConversationLike,
  ConversationListItem,
  ConversationMember,
  ConversationUser,
  IConversation,
} from "../types/conversation.js";
import buildDirectKey from "../utils/directKey.js";
import HttpError from "../utils/httpError.js";
import MemberShip from "../models/member.model.js";
import { HydratedDocument } from "mongoose";
import { getMemberShip } from "../utils/memberShip.js";
import { isOnline } from "./presence.service.js";
import Message from "../models/message.model.js";

// Members of a group, oldest first (the creator comes first).
const getGroupMembers = async (
  conversationId: string,
): Promise<ConversationMember[]> => {
  const memberships = await MemberShip.find({ conversationId })
    .select("userId role lastReadMessageId")
    .sort({ createdAt: 1 })
    .lean();

  const users = await User.find({
    _id: { $in: memberships.map((m) => m.userId) },
  })
    .select("username avatarUrl")
    .lean();

  const usernameById = new Map(
    users.map((u) => [
      u._id.toString(),
      { username: u.username, avatarUrl: u.avatarUrl ?? null },
    ]),
  );

  // a member whose account was deleted is skipped
  return memberships.flatMap((m) => {
    const userId = m.userId.toString();
    const user = usernameById.get(userId);
    return user
      ? [
          {
            id: userId,
            username: user.username,
            avatarUrl: user.avatarUrl,

            role: m.role,
            isOnline: isOnline(userId),
            lastReadMessageId: m.lastReadMessageId?.toString() ?? null,
          },
        ]
      : [];
  });
};

const toListItem = (
  conversation: ConversationLike,
  anotherUser: ConversationUser | null,
  lastMessagePreview: string | null = null,
): ConversationListItem => ({
  id: conversation._id.toString(),
  type: conversation.type,
  name: conversation.name ?? null,
  avatarUrl: conversation.avatarUrl ?? null,
  anotherUser,
  lastMessageAt: conversation.lastMessageAt?.toISOString() ?? null,
  createdAt: conversation.createdAt.toISOString(),
  lastMessagePreview,
});

const LIST_LIMIT = 50;

//********************************/
// Post Direct Conversation Chat
export const startDirect = async (
  currentUserId: string,
  targetUserId: string,
): Promise<{ conversation: ConversationListItem; created: boolean }> => {
  if (currentUserId === targetUserId) {
    throw new HttpError(400, "You cannot start a conversation with yourself.");
  }
  const targetUser = await User.findById(targetUserId).select(
    "username avatarUrl createdAt",
  );

  if (!targetUser) throw new HttpError(404, "User not found.");
  const anotherUser = {
    id: targetUser.id,
    username: targetUser.username,
    avatarUrl: targetUser.avatarUrl,
    isOnline: isOnline(targetUser.id),
    lastReadMessageId: null as string | null,
    createdAt: targetUser.createdAt,
  };
  const directKey = buildDirectKey(currentUserId, targetUserId);

  const existingConversation = await Conversation.findOne({ directKey });

  if (existingConversation) {
    const theirs = await getMemberShip(existingConversation.id, targetUserId);
    return {
      conversation: toListItem(existingConversation, {
        ...anotherUser,
        lastReadMessageId: theirs?.lastReadMessageId?.toString() ?? null,
      }),
      created: false,
    };
  }
  // If Not There is Conversation
  const session = await mongoose.startSession();
  try {
    let conversation: HydratedDocument<IConversation> | undefined;

    await session.withTransaction(async () => {
      const [created] = await Conversation.create(
        [{ type: "direct", createdBy: currentUserId, directKey }],
        { session },
      );

      await MemberShip.insertMany(
        [
          { conversationId: created._id, userId: currentUserId },
          { conversationId: created._id, userId: targetUserId },
        ],
        {
          session,
        },
      );
      conversation = created;
    });
    return {
      conversation: toListItem(conversation!, {
        ...anotherUser,
        lastReadMessageId: null,
      }),
      created: true,
    };
  } catch (error: any) {
    if (error.code === 11000) {
      const winner = await Conversation.findOne({ directKey });
      if (winner) {
        return {
          conversation: toListItem(winner, anotherUser),
          created: false,
        };
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

//********************************/

// Get All Conversations Of Current User
export const listConversations = async (currentUserId: string) => {
  const PREVIEW_LENGTH = 80;

  // 1) my memberships

  const myMemberShips = await MemberShip.find({ userId: currentUserId })
    .select("conversationId")
    .lean();
  const conversationIds = myMemberShips.map((m) => m.conversationId);

  // 2) Get my conversations that have at least one message, newest first
  const conversations = await Conversation.find({
    _id: { $in: conversationIds },
    lastMessageAt: { $exists: true },
  })
    .sort({ lastMessageAt: -1 })
    .limit(LIST_LIMIT)
    .lean();

  // 3) Get the other member of each direct conversation
  const directIds = conversations
    .filter((c) => c.type === "direct")
    .map((c) => c._id);

  const otherMemberShips = await MemberShip.find({
    conversationId: { $in: directIds },
    userId: { $ne: currentUserId },
  })
    .select("conversationId userId lastReadMessageId createdAt")
    .lean();

  const lastMessage = await Message.find({
    _id: {
      $in: conversations.flatMap((c) => (c.lastMessage ? [c.lastMessage] : [])),
    },
  })
    .select("text type")
    .lean();

  const previewById = new Map(
    lastMessage.map((m) => [
      m._id.toString(),
      m.type === "audio"
        ? "🎤 Voice message"
        : m.type === "image"
          ? m.text
            ? `📷 ${m.text}`
            : "📷 Photo"
          : (m.text ?? "").slice(0, PREVIEW_LENGTH),
    ]),
  );

  // 4) Get their Usernames of Users in direct conversation
  const users = await User.find({
    _id: { $in: otherMemberShips.map((m) => m.userId) },
  })
    .select("username avatarUrl createdAt")
    .lean();

  const usernameById = new Map(
    users.map((u) => [
      u._id.toString(),
      { username: u.username, avatarUrl: u.avatarUrl, createdAt: u.createdAt },
    ]),
  );

  const anotherUserByConversation = new Map<string, ConversationUser>();

  for (const m of otherMemberShips) {
    const userId = m.userId.toString();
    const username = usernameById.get(userId);

    if (username) {
      anotherUserByConversation.set(m.conversationId.toString(), {
        id: userId,
        username: username.username,
        avatarUrl: username.avatarUrl ?? null,
        isOnline: isOnline(userId),
        lastReadMessageId: m.lastReadMessageId?.toString() ?? null,
        createdAt: username.createdAt,
      });
    }
  }

  return conversations.map((c) =>
    toListItem(
      c,
      anotherUserByConversation.get(c._id.toString()) ?? null,
      (c.lastMessage && previewById.get(c.lastMessage.toString())) || null,
    ),
  );
};

//********************************/

// Get Single Conversation
export const getConversationById = async (
  id: string,
  currentUserId: string,
): Promise<ConversationListItem> => {
  const notFound = () => new HttpError(404, "Conversation not found.");

  const memberShip = await getMemberShip(id, currentUserId);
  if (!memberShip) throw notFound();

  const conversation = await Conversation.findById(id).lean();
  if (!conversation) throw notFound();

  let anotherUser: ConversationUser | null = null;

  if (conversation.type === "group") {
    return {
      ...toListItem(conversation, null),
      members: await getGroupMembers(id),
    };
  }

  if (conversation.type === "direct") {
    const otherMemberShip = await MemberShip.findOne({
      conversationId: id,
      userId: { $ne: currentUserId },
    })
      .select("userId lastReadMessageId")
      .lean();
    if (otherMemberShip) {
      const user = await User.findById(otherMemberShip.userId)
        .select("username avatarUrl createdAt")
        .lean();
      if (user) {
        anotherUser = {
          id: user._id.toString(),
          username: user.username,
          avatarUrl: user.avatarUrl ?? null,
          isOnline: isOnline(user._id.toString()),
          lastReadMessageId:
            otherMemberShip.lastReadMessageId?.toString() ?? null,
          createdAt: user.createdAt,
        };
      }
    }
  }
  return toListItem(conversation, anotherUser);
};

const MAX_GROUP_MEMBERS = 50;

// Create Group
export const createGroup = async (
  currentUserId: string,
  name: string,
  memberIds: string[],
): Promise<ConversationListItem> => {
  // 1) unique members, without me
  const otherIds = [...new Set(memberIds)].filter((id) => id !== currentUserId);

  if (otherIds.length === 0) {
    throw new HttpError(400, "Add at least one other member.");
  }

  if (otherIds.length + 1 > MAX_GROUP_MEMBERS) {
    throw new HttpError(
      400,
      `A group can have at most ${MAX_GROUP_MEMBERS} members.`,
    );
  }

  // 2) every member must exist

  const found = await User.countDocuments({ _id: { $in: otherIds } });
  if (found !== otherIds.length) {
    throw new HttpError(404, "One or more users were not found.");
  }
  // 3) the conversation and all memberships, together

  const session = await mongoose.startSession();

  try {
    let conversation: HydratedDocument<IConversation> | undefined;
    await session.withTransaction(async () => {
      const [created] = await Conversation.create(
        [
          {
            type: "group",
            name,
            createdBy: currentUserId,
            lastMessageAt: new Date(),
          },
        ],
        {
          session,
        },
      );

      await MemberShip.insertMany(
        [
          {
            conversationId: created._id,
            userId: currentUserId,
            role: "admin",
          },

          ...otherIds.map((userId) => ({
            conversationId: created._id,
            userId,
            role: "member" as const,
          })),
        ],
        {
          session,
        },
      );
      conversation = created;
    });
    return toListItem(conversation!, null);
  } finally {
    await session.endSession();
  }
};
