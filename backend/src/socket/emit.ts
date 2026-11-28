import { getIO, userRoom } from "./io.js";
import Membership from "../models/member.model.js";

export const emitToConversation = async (
  conversationId: string,
  event: string,
  payload: unknown,
  options: { exceptUserId?: string } = {},
) => {
  try {
    const members = await Membership.find({ conversationId })
      .select("userId")
      .lean();
    const rooms = members
      .map((m) => m.userId.toString())
      .filter((id) => id !== options.exceptUserId)
      .map(userRoom);

    getIO().to(rooms).emit(event, payload);
  } catch (error: any) {
    console.error(`Could not emit ${event}:`, error.message);
  }
};
