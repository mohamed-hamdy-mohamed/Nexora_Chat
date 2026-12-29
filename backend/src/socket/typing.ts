import { isValidObjectId } from "mongoose";
import { Socket } from "socket.io";
import { emitToConversation } from "./emit.js";
import { getMemberShip } from "../utils/memberShip.js";
import { createEventLimiter } from "../utils/eventLimiter.js";

export const registerTypingHandlers = (socket: Socket) => {
  const userId: string = socket.data.userId;
  const allowTyping = createEventLimiter(20, 10_000);

  socket.on("typing", async (data) => {
    if (!allowTyping()) return;

    const conversationId = data?.conversationId;
    const isTyping = data?.isTyping;

    if (
      typeof conversationId !== "string" ||
      !isValidObjectId(conversationId)
    ) {
      return;
    }
    if (typeof isTyping !== "boolean") return;

    try {
      const membership = await getMemberShip(conversationId, userId);
      if (!membership) return;

      await emitToConversation(
        conversationId,
        "typing:update",
        { conversationId, userId, isTyping },
        { exceptUserId: userId },
      );
    } catch (error: any) {
      console.error("typing error:", error.message);
    }
  });
};
