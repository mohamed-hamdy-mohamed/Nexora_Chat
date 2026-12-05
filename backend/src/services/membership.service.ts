import MemberShip from "../models/member.model.js";

export const getContactIds = async (userId: string): Promise<string[]> => {
  const mine = await MemberShip.find({
    userId,
    $or: [{ status: "active" }, { status: { $exists: false } }],
  })
    .select("conversationId")
    .lean();

  const others = await MemberShip.find({
    conversationId: { $in: mine.map((m) => m.conversationId) },
    userId: { $ne: userId },
    $or: [{ status: "active" }, { status: { $exists: false } }],
  })
    .select("userId")
    .lean();

  return [...new Set(others.map((m) => m.userId.toString()))];
};
