import User from "../models/user.model.js";
import { UserSearchResult } from "../types/user.js";

const SEARCH_LIMIT = 10;

export const getSearchUsers = async (
  q: string,
  currentUserId: string,
): Promise<UserSearchResult[]> => {
  const term = q.trim().toLowerCase();
  const filters = term.includes("@")
    ? { email: term }
    : { usernameLower: { $gte: term, $lt: term + "\uffff" } };

  const users = await User.find({ ...filters, _id: { $ne: currentUserId } })
    .select("username createdAt")
    .sort({ usernameLower: 1 })
    .limit(SEARCH_LIMIT)
    .lean();

  return users.map((user) => ({
    id: user._id.toString(),
    username: user.username,
    createdAt: user.createdAt,
  }));
};
