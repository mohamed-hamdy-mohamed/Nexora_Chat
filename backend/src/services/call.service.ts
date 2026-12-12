import crypto from "node:crypto";

export type EndReason =
  | "ended"
  | "declined"
  | "cancelled"
  | "missed"
  | "dropped";

export type Call = {
  id: string;
  conversationId: string;
  callerId: string;
  calleeId: string;
  video: boolean;
  callerSocketId: string;
  calleeSocketId?: string; // set when the callee accepts: the tab that carries the call
  answeredAt?: number;
  ringTimer?: NodeJS.Timeout;
};

export const RING_TIMEOUT_MS = 30_000;

const calls = new Map<string, Call>();
const callOfUser = new Map<string, string>();

export const getCall = (callId: string) => calls.get(callId);
export const isBusy = (userId: string) => callOfUser.has(userId);

export const getCallOfUsers = (userId: string) => {
  const callId = callOfUser.get(userId);
  return callId ? calls.get(callId) : undefined;
};

export const createCall = (
  params: Pick<
    Call,
    "conversationId" | "callerId" | "calleeId" | "video" | "callerSocketId"
  >,
  onRingTimeout: (call: Call) => void,
): Call => {
  const call: Call = { id: crypto.randomUUID(), ...params };
  calls.set(call.id, call);
  callOfUser.set(call.callerId, call.id);
  callOfUser.set(call.calleeId, call.id);
  call.ringTimer = setTimeout(() => onRingTimeout(call), RING_TIMEOUT_MS);
  return call;
};

export const markAnswered = (call: Call, calleeSocketId: string) => {
  clearTimeout(call.ringTimer);
  call.ringTimer = undefined;
  call.calleeSocketId = calleeSocketId;
  call.answeredAt = Date.now();
};

export const releaseCall = (callId: string) => {
  const call = calls.get(callId);
  if (!call) return;

  clearTimeout(call.ringTimer);
  calls.delete(callId);
  callOfUser.delete(call.callerId);
  callOfUser.delete(call.calleeId);
};
