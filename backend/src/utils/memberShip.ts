import MemberShip from "../models/member.model.js";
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






