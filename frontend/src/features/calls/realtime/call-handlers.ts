import toast from "react-hot-toast";
import {
  createPeerConnection,
  loseConnection,
  wirePeerConnection,
} from "../utils/call-peer-connection";
import { startRing, stopRing } from "../utils/ringtone";
import {
  armRingTimer,
  blankDetails,
  callRuntime,
  callStore,
  clearRingTimer,
  goIdle,
  isLive,
  notifyConnectionLost,
  patch,
  presentEnded,
} from "../utils/call-store";
import {
  descriptionInit,
  emitSignal,
  openSignaling,
  parseEnded,
  parseIncoming,
  readCallId,
} from "./call-signaling";

export function handleCallIncoming(payload: unknown) {
  const incoming = parseIncoming(payload);
  if (!incoming) return;
  if (callStore.get().phase !== "idle") return;
  if (callRuntime.activeAttempt) {
    callRuntime.activeAttempt.cancelled = true;
    callRuntime.activeAttempt = null;
  }
  patch({
    phase: "incoming",
    ...blankDetails({
      callId: incoming.callId,
      conversationId: incoming.conversationId,
      video: incoming.video,
      peer: incoming.from,
      role: "callee",
      cameraEnabled: false,
    }),
  });
  startRing("incoming");
  armRingTimer();
}

export async function handleCallAccepted(payload: unknown) {
  const callId = readCallId(payload);
  if (!callId) return;
  const state = callStore.get();
  if (state.phase !== "calling" || state.callId !== callId) return;
  const attempt = callRuntime.activeAttempt;
  const localStream = callRuntime.session?.localStream;
  if (!attempt || !localStream || !callRuntime.session) return;

  stopRing();
  clearRingTimer();
  let pc: RTCPeerConnection;
  try {
    pc = await createPeerConnection(localStream);
  } catch {
    if (!isLive(attempt)) return;
    goIdle();
    toast.error("Couldn't connect the call.");
    return;
  }

  const active = callRuntime.session;
  if (!isLive(attempt) || active?.localStream !== localStream) {
    pc.close();
    return;
  }
  const current = callStore.get();
  if (current.phase !== "calling" || current.callId !== callId) {
    pc.close();
    return;
  }

  active.pc = pc;
  wirePeerConnection(pc, attempt, callId);
  patch({ ...current, phase: "connecting" });
  openSignaling(pc, attempt);

  try {
    const offer = await pc.createOffer();
    if (!isLive(attempt) || callRuntime.session?.pc !== pc) return;
    await pc.setLocalDescription(offer);
    if (!isLive(attempt) || callRuntime.session?.pc !== pc) return;
    emitSignal({
      callId,
      type: "offer",
      data: descriptionInit(pc.localDescription ?? offer),
    });
  } catch {
    loseConnection(callId, attempt);
  }
}

export function handleCallEnded(payload: unknown) {
  const ended = parseEnded(payload);
  if (!ended) return;
  const state = callStore.get();
  if (state.phase === "idle" || state.phase === "ended") return;
  if (state.callId && state.callId !== ended.callId) return;
  if (!state.callId) return;
  if (ended.reason === "dropped" && state.phase !== "incoming") {
    notifyConnectionLost();
  }
  if (state.phase === "incoming") {
    goIdle();
    return;
  }
  presentEnded(ended.reason);
}

export function handleCallDismiss(payload: unknown) {
  const callId = readCallId(payload);
  if (!callId) return;
  const state = callStore.get();
  if (state.phase !== "incoming" || state.callId !== callId) return;
  goIdle();
}

export function handleCallSocketDisconnect() {
  const state = callStore.get();
  if (state.phase === "idle" || state.phase === "ended") return;
  const active = state.phase === "connecting" || state.phase === "connected";
  if (active) notifyConnectionLost();
  goIdle();
}
