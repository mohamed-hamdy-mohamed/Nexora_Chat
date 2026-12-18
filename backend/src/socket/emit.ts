import { getIO, userRoom } from "./io.js";
import Membership from "../models/member.model.js";
import { getContactIds } from "../services/membership.service.js";

export const emitToConversation = async (
  conversationId: string,
  event: string,
  payload: unknown,
  options: { exceptUserId?: string } = {},
) => {
  try {
    const members = await Membership.find({
      conversationId,
      $or: [{ status: "active" }, { status: { $exists: false } }],
    })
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

// Tells everyone affected that a conversation changed so their sidebar refetches.
// extraUserIds covers users who are no longer members (removed, left, or group deleted).

export const emitConversationChanged = async (
  conversationId: string,
  extraUserIds: string[] = [],
) => {
  try {
    const members = await Membership.find({
      conversationId,
      $or: [{ status: "active" }, { status: { $exists: false } }],
    })
      .select("userId")
      .lean();

    const ids = [
      ...new Set([...members.map((m) => m.userId.toString()), ...extraUserIds]),
    ];

    getIO()
      .to([...ids].map(userRoom))
      .emit("conversation:changed", { conversationId });
  } catch (error: any) {
    console.error("Could not emit conversation:changed:", error.message);
  }
};

// Tells the user's contacts (and the user's other tabs) that a profile field changed.

export const emitUserUpdated = async (
  userId: string,
  patch: { avatarUrl: string | null },
) => {
  try {
    const contactIds = await getContactIds(userId);

    const rooms = [userId, ...contactIds].map(userRoom);

    getIO()
      .to(rooms)
      .emit("user:updated", { userId, ...patch });
  } catch (error: any) {
    console.error("Could not emit user:updated:", error.message);
  }
};

export const emitToUser = (userId: string, event: string, payload: unknown) => {
  try {
    getIO().to(userRoom(userId)).emit(event, payload);
  } catch (error: any) {
    console.error(`Could not emit ${event}:`, error.message);
  }
};

// True when at least one open tab of the user is on screen right now.
export const isUserViewing = async (userId: string) => {
  const sockets = await getIO().in(userRoom(userId)).fetchSockets();
  return sockets.some((socket) => socket.data.visible === true);
};
