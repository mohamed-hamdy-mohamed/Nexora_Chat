import type { Socket } from "socket.io-client";
import type {
  CallAck,
  CallEndReason,
  CallPeer,
  CallSignalEvent,
  IncomingCallEvent,
} from "../types/types";
import type { Attempt } from "../utils/call-store";
import { callRuntime, callStore, isLive, liveState } from "../utils/call-store";

export function bindCallSocket(next: Socket) {
  callRuntime.socket = next;
}

export function unbindCallSocket(next: Socket) {
  if (callRuntime.socket === next) callRuntime.socket = null;
}

function normalizeAck(value: unknown): CallAck {
  if (!value || typeof value !== "object")
    return { ok: false, error: "invalid" };
  const ack = value as { ok?: unknown; callId?: unknown; error?: unknown };
  return {
    ok: ack.ok === true,
    callId: typeof ack.callId === "string" ? ack.callId : undefined,
    error: typeof ack.error === "string" ? ack.error : undefined,
  };
}

export function emitSignal(payload: CallSignalEvent) {
  callRuntime.socket?.emit("call:signal", payload);
}

export function emitWithAck(
  event: "call:invite" | "call:accept",
  payload: object,
) {
  const current = callRuntime.socket;
  if (!current?.connected) {
    return Promise.resolve<CallAck>({ ok: false, error: "disconnected" });
  }
  return new Promise<CallAck>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, error: "timeout" });
    }, 10_000);
    current.emit(event, payload, (response: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(normalizeAck(response));
    });
  });
}

export function descriptionInit(
  description: RTCSessionDescription | RTCSessionDescriptionInit,
): RTCSessionDescriptionInit {
  return { type: description.type, sdp: description.sdp };
}

function enqueue(task: () => Promise<void> | void) {
  callRuntime.signalChain = callRuntime.signalChain.then(task).then(
    () => undefined,
    () => undefined,
  );
}

export function readCallId(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const callId = (payload as { callId?: unknown }).callId;
  return typeof callId === "string" && callId ? callId : null;
}

function parsePeer(value: unknown): CallPeer | null {
  if (!value || typeof value !== "object") return null;
  const peer = value as {
    id?: unknown;
    username?: unknown;
    avatarUrl?: unknown;
  };
  if (typeof peer.id !== "string" || typeof peer.username !== "string") {
    return null;
  }
  return {
    id: peer.id,
    username: peer.username,
    avatarUrl: typeof peer.avatarUrl === "string" ? peer.avatarUrl : null,
  };
}

export function parseIncoming(payload: unknown): IncomingCallEvent | null {
  if (!payload || typeof payload !== "object") return null;
  const event = payload as {
    callId?: unknown;
    conversationId?: unknown;
    video?: unknown;
    from?: unknown;
  };
  const from = parsePeer(event.from);
  if (
    typeof event.callId !== "string" ||
    typeof event.conversationId !== "string" ||
    typeof event.video !== "boolean" ||
    !from
  ) {
    return null;
  }
  return {
    callId: event.callId,
    conversationId: event.conversationId,
    video: event.video,
    from,
  };
}

export function parseEnded(
  payload: unknown,
): { callId: string; reason: CallEndReason } | null {
  const callId = readCallId(payload);
  if (!callId || !payload || typeof payload !== "object") return null;
  const reason = (payload as { reason?: unknown }).reason;
  if (
    reason !== "ended" &&
    reason !== "declined" &&
    reason !== "cancelled" &&
    reason !== "missed" &&
    reason !== "dropped"
  ) {
    return null;
  }
  return { callId, reason };
}

function parseSignal(payload: unknown): CallSignalEvent | null {
  if (!payload || typeof payload !== "object") return null;
  const event = payload as { callId?: unknown; type?: unknown; data?: unknown };
  if (
    typeof event.callId !== "string" ||
    !event.data ||
    typeof event.data !== "object"
  ) {
    return null;
  }
  if (event.type === "candidate") {
    const candidate = event.data as { candidate?: unknown };
    if (typeof candidate.candidate !== "string") return null;
    return {
      callId: event.callId,
      type: "candidate",
      data: event.data as RTCIceCandidateInit,
    };
  }
  if (event.type !== "offer" && event.type !== "answer") return null;
  const description = event.data as { type?: unknown; sdp?: unknown };
  if (typeof description.sdp !== "string") return null;
  return {
    callId: event.callId,
    type: event.type,
    data: event.data as RTCSessionDescriptionInit,
  };
}

async function addCandidate(
  pc: RTCPeerConnection,
  candidate: RTCIceCandidateInit,
) {
  try {
    await pc.addIceCandidate(candidate);
  } catch {
    // Late or duplicate candidates are safe to drop.
  }
}

async function applySignalNow(attempt: Attempt, signal: CallSignalEvent) {
  const current = callRuntime.session;
  const pc = current?.pc;
  if (!pc || !current || !isLive(attempt)) return;
  const state = liveState();
  if (!state || state.callId !== signal.callId || state.phase === "ended")
    return;

  if (signal.type === "candidate") {
    const candidate = signal.data as RTCIceCandidateInit;
    if (!current.remoteReady) {
      current.pendingCandidates.push(candidate);
      return;
    }
    await addCandidate(pc, candidate);
    return;
  }

  if (signal.type === "offer") {
    if (state.role !== "callee") return;
    await pc.setRemoteDescription(signal.data as RTCSessionDescriptionInit);
    const afterRemote = callRuntime.session;
    if (!afterRemote || !isLive(attempt)) return;
    afterRemote.remoteReady = true;
    const queued = afterRemote.pendingCandidates.splice(0);
    for (const candidate of queued) await addCandidate(pc, candidate);
    const answer = await pc.createAnswer();
    const afterAnswer = callRuntime.session;
    if (!afterAnswer || !isLive(attempt)) return;
    await pc.setLocalDescription(answer);
    if (!isLive(attempt)) return;
    emitSignal({
      callId: signal.callId,
      type: "answer",
      data: descriptionInit(pc.localDescription ?? answer),
    });
    return;
  }

  if (state.role !== "caller" || pc.signalingState !== "have-local-offer")
    return;
  await pc.setRemoteDescription(signal.data as RTCSessionDescriptionInit);
  const afterAnswerRemote = callRuntime.session;
  if (!afterAnswerRemote || !isLive(attempt)) return;
  afterAnswerRemote.remoteReady = true;
  const queued = afterAnswerRemote.pendingCandidates.splice(0);
  for (const candidate of queued) await addCandidate(pc, candidate);
}

export function openSignaling(pc: RTCPeerConnection, attempt: Attempt) {
  enqueue(async () => {
    const current = callRuntime.session;
    if (!isLive(attempt) || !current || current.pc !== pc) return;
    current.signalingOpen = true;
    const queued = callRuntime.earlySignals.splice(0);
    for (const signal of queued) {
      if (!isLive(attempt)) return;
      await applySignalNow(attempt, signal);
    }
  });
}

export function handleCallSignal(payload: unknown) {
  const signal = parseSignal(payload);
  if (!signal) return;
  const state = callStore.get();
  if (
    state.phase === "idle" ||
    state.phase === "ended" ||
    state.phase === "incoming" ||
    state.callId !== signal.callId
  ) {
    return;
  }
  const attempt = callRuntime.activeAttempt;
  if (!attempt) return;
  enqueue(async () => {
    if (!isLive(attempt)) return;
    const current = callRuntime.session;
    if (!current?.pc || !current.signalingOpen) {
      callRuntime.earlySignals.push(signal);
      return;
    }
    await applySignalNow(attempt, signal);
  });
}
