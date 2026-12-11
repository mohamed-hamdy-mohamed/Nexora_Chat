import mongoose, { Types } from "mongoose";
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
import {
  assertMember,
  getMemberShip,
  getMemberShipAnyStatus,
} from "../utils/memberShip.js";
import { isOnline } from "./presence.service.js";
import Message from "../models/message.model.js";
import { MembershipStatus } from "../types/membership.js";
import { announce } from "../utils/announce.js";
import { MessageType, PreviewMessage } from "../types/message.js";

// Members of a group, oldest first (the creator comes first).
const getGroupMembers = async (
  conversationId: string,
  ownerId: String,
): Promise<ConversationMember[]> => {
  // Get Conversation to Get the Owner

  const conversation = await Conversation.findById(conversationId)
    .select("createdBy")
    .lean();

  if (!conversation) {
    throw new HttpError(404, "Conversation not found.");
  }

  const memberships = await MemberShip.find({
    conversationId,
    $or: [{ status: "active" }, { status: { $exists: false } }],
  })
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
            avatarUrl: user.avatarUrl ?? null,
            role: m.role,
            isOwner: userId === ownerId,
            isOnline: isOnline(userId),
            lastReadMessageId: m.lastReadMessageId?.toString() ?? null,
          },
        ]
      : [];
  });
};

type ListItemExtras = {
  preview?: string | null;
  membershipStatus?: MembershipStatus;
  unreadCount?: number;
};

const toListItem = (
  conversation: ConversationLike,
  anotherUser: ConversationUser | null,
  extras: ListItemExtras = {},
): ConversationListItem => ({
  id: conversation._id.toString(),
  type: conversation.type,
  name: conversation.name ?? null,
  avatarUrl: conversation.avatarUrl ?? null,
  anotherUser,
  lastMessageAt: conversation.lastMessageAt?.toISOString() ?? null,
  createdAt: conversation.createdAt.toISOString(),

  lastMessagePreview: extras.preview ?? null,
  memberShipStatus: extras.membershipStatus ?? "active",
  unreadCount: extras.unreadCount ?? 0,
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
// Get All Conversations Of Current User
export const listConversations = async (currentUserId: string) => {
  const PREVIEW_LENGTH = 80;

  // 1) Get my memberships and drop hidden conversations
  const myMemberShips = await MemberShip.find({ userId: currentUserId })
    .select(
      "conversationId status leftAt hidden clearedBeforeMessageId lastReadMessageId",
    )
    .lean();

  const visible = myMemberShips.filter((m) => !m.hidden);
  const conversationIds = visible.map((m) => m.conversationId);

  const myById = new Map(
    myMemberShips.map((m) => [m.conversationId.toString(), m]),
  );

  // 2) Calculate unread messages
  const laterId = (a?: Types.ObjectId, b?: Types.ObjectId) =>
    a && b ? (a.toString() > b.toString() ? a : b) : (a ?? b);

  // Former members have nothing unread
  const active = visible.filter((m) => (m.status ?? "active") === "active");

  const unreadConditions = active.map((m) => {
    const lowerBound = laterId(m.lastReadMessageId, m.clearedBeforeMessageId);

    return {
      conversationId: m.conversationId,
      ...(lowerBound ? { _id: { $gt: lowerBound } } : {}),
    };
  });

  const me = new Types.ObjectId(currentUserId);

  const unreadRows =
    unreadConditions.length === 0
      ? []
      : await Message.aggregate<{
          _id: Types.ObjectId;
          count: number;
        }>([
          {
            $match: {
              senderId: { $ne: me },
              type: { $ne: "system" },
              deletedAt: { $exists: false },
              hiddenFor: { $ne: me },
              $or: unreadConditions,
            },
          },
          {
            $group: {
              _id: "$conversationId",
              count: { $sum: 1 },
            },
          },
        ]);

  const unreadById = new Map(
    unreadRows.map((r) => [r._id.toString(), r.count]),
  );

  // 3) Get my conversations, newest first
  const conversations = await Conversation.find({
    _id: { $in: conversationIds },
    lastMessageAt: { $exists: true },
  })
    .sort({ lastMessageAt: -1 })
    .limit(LIST_LIMIT)
    .lean();

  // 4) Get the other member of each direct conversation
  const directIds = conversations
    .filter((c) => c.type === "direct")
    .map((c) => c._id);

  const otherMemberShips = await MemberShip.find({
    conversationId: { $in: directIds },
    userId: { $ne: currentUserId },
  })
    .select("conversationId userId lastReadMessageId createdAt")
    .lean();

  // 5) Get last messages
  const lastMessage = await Message.find({
    _id: {
      $in: conversations.flatMap((c) => (c.lastMessage ? [c.lastMessage] : [])),
    },
  })
    .select("text type deletedAt hiddenFor")
    .lean();

  // 6) Store messages by their IDs
  const lastMessageById = new Map(
    lastMessage.map((m) => [m._id.toString(), m]),
  );

  // 7) Generate message preview
  const previewOf = (m: PreviewMessage): string | null => {
    if (m.deletedAt) return "🚫 This message was deleted";

    if (m.hiddenFor?.some((id) => id.toString() === currentUserId)) {
      return null;
    }

    return m.type === "audio"
      ? "🎤 Voice message"
      : m.type === "image"
        ? m.text
          ? `📷 ${m.text}`
          : "📷 Photo"
        : (m.text ?? "").slice(0, PREVIEW_LENGTH);
  };

  // 8) Get usernames of users in direct conversations
  const users = await User.find({
    _id: { $in: otherMemberShips.map((m) => m.userId) },
  })
    .select("username avatarUrl createdAt")
    .lean();

  const usernameById = new Map(
    users.map((u) => [
      u._id.toString(),
      {
        username: u.username,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
      },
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

  // 9) Build conversation list items
  const items = conversations.map((c) => {
    const key = c._id.toString();

    const mine = myById.get(key);
    const status = mine?.status ?? "active";

    const unreadCount = unreadById.get(key) ?? 0;

    // Get the last message of this conversation
    const lastMessageOfConversation = c.lastMessage
      ? lastMessageById.get(c.lastMessage.toString())
      : undefined;

    // Check if the user cleared this conversation
    const cleared =
      mine?.clearedBeforeMessageId &&
      c.lastMessage &&
      c.lastMessage.toString() <= mine.clearedBeforeMessageId.toString();

    // Generate preview
    const preview = cleared
      ? null
      : lastMessageOfConversation
        ? previewOf(lastMessageOfConversation)
        : null;

    const item = toListItem(c, anotherUserByConversation.get(key) ?? null, {
      preview,
      membershipStatus: status,
      unreadCount,
    });

    if (status === "active") return item;

    // Former members see the moment they left or were removed
    return {
      ...item,
      lastMessageAt: mine?.leftAt?.toISOString() ?? item.lastMessageAt,
      lastMessagePreview: status === "left" ? "You left" : "You were removed",
      unreadCount: 0,
    };
  });

  return items.sort((a, b) =>
    (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""),
  );
};

//********************************/

// Get Single Conversation
export const getConversationById = async (
  conversationId: string,
  currentUserId: string,
): Promise<ConversationListItem> => {
  const notFound = () => new HttpError(404, "Conversation not found.");

  // any status: a former member can still open the group to read it
  const memberShip = await getMemberShipAnyStatus(
    conversationId,
    currentUserId,
  );
  if (!memberShip) throw notFound();

  const conversation = await Conversation.findById(conversationId).lean();
  if (!conversation) throw notFound();

  let anotherUser: ConversationUser | null = null;

  if (conversation.type === "group") {
    return {
      ...toListItem(conversation, null, {
        membershipStatus: memberShip.status ?? "active",
      }),
      members: await getGroupMembers(
        conversationId,
        conversation.createdBy.toString(),
      ),
    };
  }

  if (conversation.type === "direct") {
    const otherMemberShip = await MemberShip.findOne({
      conversationId: conversationId,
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

    await announce(
      conversation!._id.toString(),
      currentUserId,
      (actor) => `${actor} created the "${name}" group`,
    );

    return toListItem(conversation!, null);
  } finally {
    await session.endSession();
  }
};

// A former member removes the group from his own list.
export const deleteMyMembership = async (
  conversationId: string,
  userId: string,
) => {
  const membership = await getMemberShipAnyStatus(conversationId, userId);
  if (!membership) throw new HttpError(404, "Conversation not found.");
  if ((membership.status ?? "active") === "active") {
    throw new HttpError(400, "Leave the group first.");
  }

  await MemberShip.deleteOne({ _id: membership._id });
};

// "Clear chat" empties MY history; hide also removes the conversation from MY list
// until a new message arrives. Nothing changes for the other members.

export const clearConversation = async (
  conversationId: string,
  currentUserId: string,
  hide: boolean,
) => {
  await assertMember(conversationId, currentUserId);

  const last = await Message.findOne({ conversationId })
    .sort({ _id: -1 })
    .select("_id")
    .lean();

  await MemberShip.updateOne(
    { conversationId, userId: currentUserId },
    { hidden: hide, ...(last ? { clearedBeforeMessageId: last._id } : {}) },
  );
};

// A new message brings a hidden conversation back to everyone who hid it.
export const unhideConversation = (conversationId: string) => {
  MemberShip.updateMany({ conversationId, hidden: true }, { hidden: false });
};
