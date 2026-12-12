import toast from "react-hot-toast";
import type { CallPeer } from "../types/types";
import {
  captureMedia,
  ensureSession,
  listCameraIds,
  toastMediaError,
} from "./call-media";
import {
  createPeerConnection,
  wirePeerConnection,
} from "./call-peer-connection";
import { resumeCallAudio, startRing, stopRing } from "./ringtone";
import { emitWithAck, openSignaling } from "../realtime/call-signaling";
import {
  armRingTimer,
  beginAttempt,
  blankDetails,
  callRuntime,
  callStore,
  clearRingTimer,
  goIdle,
  isLive,
  patch,
  stopStream,
} from "./call-store";

function toastInviteError(error: string | undefined) {
  if (error === "busy") {
    toast.error("User is busy");
    return;
  }
  if (error === "unavailable") {
    toast.error("User is offline");
    return;
  }
  if (error === "already_in_call") {
    toast.error("You're already in a call");
    return;
  }
  if (error === "not_allowed") {
    toast.error("You can't call in this chat");
    return;
  }
  toast.error("Couldn't start the call.");
}

export function releaseCallLocally() {
  goIdle();
}

export async function startCall(input: {
  conversationId: string;
  video: boolean;
  peer: CallPeer;
}) {
  resumeCallAudio();
  if (callStore.get().phase !== "idle" || callRuntime.activeAttempt) return;
  const attempt = beginAttempt();

  let localStream: MediaStream;
  try {
    localStream = await captureMedia(input.video);
  } catch (error: unknown) {
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    attempt.cancelled = true;
    toastMediaError(error, input.video);
    return;
  }

  if (!isLive(attempt) || callStore.get().phase !== "idle") {
    stopStream(localStream);
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    return;
  }

  const cameraIds = input.video ? await listCameraIds() : [];
  if (!isLive(attempt) || callStore.get().phase !== "idle") {
    stopStream(localStream);
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    return;
  }

  ensureSession(attempt, localStream);
  patch({
    phase: "calling",
    ...blankDetails({
      conversationId: input.conversationId,
      video: input.video,
      peer: input.peer,
      role: "caller",
      cameraEnabled: input.video,
      cameraCount: cameraIds.length,
      localStream,
    }),
  });
  startRing("outgoing");
  armRingTimer();

  const ack = await emitWithAck("call:invite", {
    conversationId: input.conversationId,
    video: input.video,
  });

  if (!isLive(attempt)) {
    if (ack.ok && ack.callId) {
      callRuntime.socket?.emit("call:cancel", { callId: ack.callId });
    }
    return;
  }

  if (!ack.ok || !ack.callId) {
    goIdle();
    toastInviteError(ack.error);
    return;
  }

  const calling = callStore.get();
  if (calling.phase !== "calling") return;
  patch({ ...calling, callId: ack.callId });
}

export async function acceptCall() {
  resumeCallAudio();
  const incoming = callStore.get();
  if (
    incoming.phase !== "incoming" ||
    !incoming.callId ||
    callRuntime.accepting
  ) {
    return;
  }
  callRuntime.accepting = true;
  const attempt = beginAttempt();
  const callId = incoming.callId;
  const video = incoming.video;
  stopRing();

  let localStream: MediaStream;
  try {
    localStream = await captureMedia(video);
  } catch (error: unknown) {
    callRuntime.accepting = false;
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    attempt.cancelled = true;
    toastMediaError(error, video);
    const still = callStore.get();
    if (still.phase === "incoming" && still.callId === callId)
      startRing("incoming");
    return;
  }

  const stillIncoming = () => {
    const state = callStore.get();
    return (
      state.phase === "incoming" && state.callId === callId && isLive(attempt)
    );
  };

  if (!stillIncoming()) {
    stopStream(localStream);
    callRuntime.accepting = false;
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    return;
  }

  let pc: RTCPeerConnection;
  try {
    pc = await createPeerConnection(localStream);
  } catch {
    stopStream(localStream);
    callRuntime.accepting = false;
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    attempt.cancelled = true;
    toast.error("Couldn't join the call.");
    const still = callStore.get();
    if (still.phase === "incoming" && still.callId === callId)
      startRing("incoming");
    return;
  }

  if (!stillIncoming()) {
    pc.close();
    stopStream(localStream);
    callRuntime.accepting = false;
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    return;
  }

  const cameraIds = video ? await listCameraIds() : [];
  if (!stillIncoming()) {
    pc.close();
    stopStream(localStream);
    callRuntime.accepting = false;
    if (callRuntime.activeAttempt === attempt) callRuntime.activeAttempt = null;
    return;
  }

  ensureSession(attempt, localStream);
  const current = callRuntime.session;
  if (!current) return;
  current.pc = pc;
  wirePeerConnection(pc, attempt, callId);
  clearRingTimer();
  patch({
    ...incoming,
    phase: "connecting",
    localStream,
    cameraEnabled: video,
    cameraCount: cameraIds.length,
    mirrored: true,
    muted: false,
  });

  const ack = await emitWithAck("call:accept", { callId });
  callRuntime.accepting = false;

  if (!isLive(attempt)) return;
  if (!ack.ok) {
    goIdle();
    toast.error("Couldn't join the call.");
    return;
  }
  openSignaling(pc, attempt);
}

export function rejectCall() {
  const state = callStore.get();
  if (state.phase !== "incoming" || !state.callId) return;
  const callId = state.callId;
  goIdle();
  callRuntime.socket?.emit("call:reject", { callId });
}

export function cancelCall() {
  const state = callStore.get();
  if (state.phase !== "calling") return;
  const callId = state.callId;
  goIdle();
  if (callId) callRuntime.socket?.emit("call:cancel", { callId });
}

export function endCall() {
  const state = callStore.get();
  if (state.phase === "calling") {
    cancelCall();
    return;
  }
  if (state.phase === "incoming") {
    rejectCall();
    return;
  }
  if (state.phase !== "connecting" && state.phase !== "connected") return;
  const callId = state.callId;
  goIdle();
  if (callId) callRuntime.socket?.emit("call:end", { callId });
}
