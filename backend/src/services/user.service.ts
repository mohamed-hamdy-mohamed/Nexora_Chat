import User from "../models/user.model.js";
import { UserSearchResult } from "../types/user.js";
import { assertValidAvatar } from "../utils/assert-image.js";
import {
  createAvatarUploadSignature,
  userAvatarPublicId,
} from "./upload.service.js";

const SEARCH_LIMIT = 10;

// Get Search User
export const getSearchUsers = async (
  q: string,
  currentUserId: string,
): Promise<UserSearchResult[]> => {
  const term = q.trim().toLowerCase();
  const filters = term.includes("@")
    ? { email: term }
    : { usernameLower: { $gte: term, $lt: term + "\uffff" } };

  const users = await User.find({ ...filters, _id: { $ne: currentUserId } })
    .select("username avatarUrl createdAt")
    .sort({ usernameLower: 1 })
    .limit(SEARCH_LIMIT)
    .lean();

  return users.map((user) => ({
    id: user._id.toString(),
    username: user.username,
    avatarUrl: user.avatarUrl ?? null,
    createdAt: user.createdAt,
  }));
};

// Create User Avatar
export const createUserAvatarSignature = async (userId: string) => {
  return createAvatarUploadSignature(userAvatarPublicId(userId));
};

// Set User Avatar  // Change Avatar
export const setUserAvatar = async (
  userId: string,
  avatar: { url: string; publicId: string },
) => {
  assertValidAvatar(userAvatarPublicId(userId), avatar);
  await User.updateOne({ _id: userId }, { avatarUrl: avatar.url });
  return avatar.url;
};

// clear User Avatar  // Delete Avatar
export const clearUserAvatar = async (userId: string) => {
  await User.updateOne({ _id: userId }, { $unset: { avatarUrl: "" } });
};
