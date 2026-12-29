import { isValidObjectId } from "mongoose";
import { Socket } from "socket.io";
import Conversation from "../models/conversation.model.js";
import MemberShip from "../models/member.model.js";
import User from "../models/user.model.js";

import {
  Call,
  EndReason,
  createCall,
  getCall,
  getCallOfUsers,
  isBusy,
  markAnswered,
  releaseCall,
} from "../services/call.service.js";
import { isOnline } from "../services/presence.service.js";
import { sendPushToUser } from "../services/push.service.js";
import { getMemberShip } from "../utils/memberShip.js";
import { emitToConversation, emitToUser } from "./emit.js";
import { getIO, userRoom } from "./io.js";
import { createSystemMessage } from "../utils/system-message.js";
import { createEventLimiter } from "../utils/eventLimiter.js";

type Reply = { ok: boolean; callId?: string; error?: string };
type CallInfo = Pick<
  Call,
  "conversationId" | "callerId" | "video" | "answeredAt"
>;

const answer = (ack: unknown, response: Reply) => {
  if (typeof ack === "function") ack(response);
};

const callFrom = (data: unknown) => {
  const callId = (data as { callId?: unknown } | null)?.callId;
  return typeof callId === "string" ? getCall(callId) : undefined;
};

const formatDuration = (ms: number) => {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

// Writes the call in the chat: "Voice call · 3:12", "Missed video call", "Voice call declined".
const logCall = async (call: CallInfo, reason: EndReason) => {
  const kind = call.video ? "video call" : "voice call";
  const icon = call.video ? "📹" : "📞";

  const text = call.answeredAt
    ? `${icon} ${kind[0].toUpperCase()}${kind.slice(1)} · ${formatDuration(Date.now() - call.answeredAt)}`
    : reason === "cancelled"
      ? `${icon} ${kind[0].toUpperCase()}${kind.slice(1)} cancelled`
      : reason === "declined"
        ? `${icon} ${kind[0].toUpperCase()}${kind.slice(1)} declined`
        : `${icon} Missed ${kind}`;

  try {
    const message = await createSystemMessage(
      call.conversationId,
      call.callerId,
      text,
    );
    void emitToConversation(call.conversationId, "newMessage", message);
  } catch (error: any) {
    console.error("Could not log the call:", error.message);
  }
};

// Ends a call for everyone: frees both users, tells both sides, writes the log.
const finishCall = async (call: Call, reason: EndReason) => {
  if (!getCall(call.id)) return; // already finished (timeout, disconnect and hang up can race)
  releaseCall(call.id);

  const payload = { callId: call.id, reason };
  getIO().to(call.callerSocketId).emit("call:ended", payload);
  emitToUser(call.calleeId, "call:ended", payload); // every tab of the callee closes its dialog

  await logCall(call, reason);
};

export const registerCallHandlers = (socket: Socket) => {
  const userId: string = socket.data.userId;
  const allowInvite = createEventLimiter(5, 60_000);

  socket.on("call:invite", async (data: unknown, ack?: unknown) => {
    if (!allowInvite()) {
      return answer(ack, { ok: false, error: "rate_limited" });
    }

    try {
      const { conversationId, video } = (data ?? {}) as {
        conversationId?: unknown;
        video?: unknown;
      };
      if (
        typeof conversationId !== "string" ||
        !isValidObjectId(conversationId) ||
        typeof video !== "boolean"
      ) {
        return answer(ack, { ok: false, error: "invalid" });
      }

      // a direct conversation where I am an active member
      const conversation = await Conversation.findById(conversationId)
        .select("type")
        .lean();
      const mine = await getMemberShip(conversationId, userId);
      if (!conversation || conversation.type !== "direct" || !mine) {
        return answer(ack, { ok: false, error: "not_allowed" });
      }

      const other = await MemberShip.findOne({
        conversationId,
        userId: { $ne: userId },
        status: "active",
      })
        .select("userId")
        .lean();
      if (!other) return answer(ack, { ok: false, error: "not_allowed" });
      const calleeId = other.userId.toString();

      if (isBusy(userId))
        return answer(ack, { ok: false, error: "already_in_call" });
      if (isBusy(calleeId)) return answer(ack, { ok: false, error: "busy" });

      if (!isOnline(calleeId)) {
        // nobody to ring: leave a missed call in the chat
        await logCall({ conversationId, callerId: userId, video }, "missed");
        return answer(ack, { ok: false, error: "unavailable" });
      }

      const call = createCall(
        {
          conversationId,
          callerId: userId,
          calleeId,
          video,
          callerSocketId: socket.id,
        },
        (timedOut) => void finishCall(timedOut, "missed"),
      );

      const caller = await User.findById(userId)
        .select("username avatarUrl")
        .lean();
      const incoming = {
        callId: call.id,
        conversationId,
        video,
        from: {
          id: userId,
          username: caller?.username ?? "Someone",
          avatarUrl: caller?.avatarUrl ?? null,
        },
      };
      emitToUser(calleeId, "call:incoming", incoming);
      void sendPushToUser(calleeId, {
        title: "Nexora",
        senderName: incoming.from.username,
        message: video ? "Incoming video call" : "Incoming voice call",
        body: incoming.from.username,
        timestamp: Date.now(),
        conversationId,
        url: `/conversations/${encodeURIComponent(conversationId)}`,
        tag: `call:${call.id}`,
        kind: "call",
        call: incoming,
      });
      answer(ack, { ok: true, callId: call.id });
    } catch (error: any) {
      console.error("call:invite error:", error.message);
      answer(ack, { ok: false, error: "server" });
    }
  });

  socket.on("call:accept", (data: unknown, ack?: unknown) => {
    const call = callFrom(data);
    if (!call || call.calleeId !== userId || call.answeredAt) {
      return answer(ack, { ok: false, error: "not_found" });
    }

    markAnswered(call, socket.id);
    socket.to(userRoom(userId)).emit("call:dismiss", { callId: call.id }); // my other tabs stop ringing
    getIO().to(call.callerSocketId).emit("call:accepted", { callId: call.id });
    answer(ack, { ok: true, callId: call.id });
  });

  socket.on("call:reject", (data: unknown) => {
    const call = callFrom(data);
    if (call && call.calleeId === userId && !call.answeredAt)
      void finishCall(call, "declined");
  });

  socket.on("call:cancel", (data: unknown) => {
    const call = callFrom(data);
    if (call && call.callerId === userId && !call.answeredAt)
      void finishCall(call, "cancelled");
  });

  socket.on("call:end", (data: unknown) => {
    const call = callFrom(data);
    const isParticipant =
      call && (call.callerId === userId || call.calleeId === userId);
    if (call && isParticipant && call.answeredAt)
      void finishCall(call, "ended");
  });

  // WebRTC offer, answer and ICE candidates: relayed only between the two sockets carrying THIS call
  socket.on("call:signal", (data: unknown) => {
    const { type, data: payload } = (data ?? {}) as {
      type?: unknown;
      data?: unknown;
    };
    const call = callFrom(data);
    if (!call || !call.answeredAt) return;
    if (type !== "offer" && type !== "answer" && type !== "candidate") return;

    const target =
      socket.id === call.callerSocketId
        ? call.calleeSocketId
        : socket.id === call.calleeSocketId
          ? call.callerSocketId
          : undefined;

    if (target)
      getIO()
        .to(target)
        .emit("call:signal", { callId: call.id, type, data: payload });
  });

  // a socket that carries the call disconnected: the call is over
  socket.on("disconnect", () => {
    const call = getCallOfUsers(userId);
    if (
      call &&
      (socket.id === call.callerSocketId || socket.id === call.calleeSocketId)
    ) {
      void finishCall(call, "dropped");
    }
  });
};
