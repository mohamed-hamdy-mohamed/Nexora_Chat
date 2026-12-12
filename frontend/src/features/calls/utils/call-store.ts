import type { Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { createStore } from "@/lib/create-store";
import type {
  CallDetails,
  CallEndReason,
  CallSignalEvent,
  CallState,
} from "../types/types";
import { stopRing } from "./ringtone";

const idleState: CallState = { phase: "idle" };

export const callStore = createStore<CallState>(idleState);

export function useCallStore(): CallState;
export function useCallStore<S>(selector: (state: CallState) => S): S;
export function useCallStore<S>(selector?: (state: CallState) => S) {
  return selector ? callStore.useStore(selector) : callStore.useStore();
}

export function resetCallStore() {
  callStore.set(idleState);
}

const ringBackupMs = 36_000;
const endedHoldMs = 1600;

export type Attempt = { id: number; cancelled: boolean };

type Session = {
  attempt: Attempt;
  pc: RTCPeerConnection | null;
  localStream: MediaStream | null;
  pendingCandidates: RTCIceCandidateInit[];
  /** True after setRemoteDescription, so ICE candidates can be applied. */
  remoteReady: boolean;
  /** False until accept/offer setup finishes, so early signals stay queued. */
  signalingOpen: boolean;
  fallbackRemote: MediaStream | null;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
  detachRemote: (() => void) | null;
  removeDeviceListener: (() => void) | null;
};

export const callRuntime: {
  socket: Socket | null;
  attemptSeq: number;
  activeAttempt: Attempt | null;
  session: Session | null;
  accepting: boolean;
  switchingCamera: boolean;
  lossNotified: boolean;
  earlySignals: CallSignalEvent[];
  signalChain: Promise<void>;
  ringTimer: ReturnType<typeof setTimeout> | null;
  endedTimer: ReturnType<typeof setTimeout> | null;
} = {
  socket: null,
  attemptSeq: 0,
  activeAttempt: null,
  session: null,
  accepting: false,
  switchingCamera: false,
  lossNotified: false,
  earlySignals: [],
  signalChain: Promise.resolve(),
  ringTimer: null,
  endedTimer: null,
};

export function beginAttempt() {
  if (callRuntime.activeAttempt) callRuntime.activeAttempt.cancelled = true;
  const attempt: Attempt = { id: ++callRuntime.attemptSeq, cancelled: false };
  callRuntime.activeAttempt = attempt;
  callRuntime.lossNotified = false;
  return attempt;
}

export function isLive(attempt: Attempt) {
  return callRuntime.activeAttempt === attempt && !attempt.cancelled;
}

export function liveState(): Exclude<CallState, { phase: "idle" }> | null {
  const state = callStore.get();
  if (state.phase === "idle") return null;
  return state;
}

export function blankDetails(
  partial: Pick<CallDetails, "conversationId" | "video" | "peer" | "role"> &
    Partial<CallDetails>,
): CallDetails {
  return {
    callId: null,
    muted: false,
    cameraEnabled: partial.video,
    cameraCount: 0,
    mirrored: true,
    previewEpoch: 0,
    localStream: null,
    remoteStream: null,
    remoteCameraOff: false,
    connectedAt: null,
    ...partial,
  };
}

export function patch(next: CallState) {
  callStore.set(next);
}

export function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => {
    track.stop();
  });
}

export function clearRingTimer() {
  if (callRuntime.ringTimer === null) return;
  clearTimeout(callRuntime.ringTimer);
  callRuntime.ringTimer = null;
}

export function armRingTimer() {
  clearRingTimer();
  callRuntime.ringTimer = setTimeout(() => {
    callRuntime.ringTimer = null;
    const state = callStore.get();
    if (state.phase === "calling" || state.phase === "incoming") goIdle();
  }, ringBackupMs);
}

function cleanupMedia() {
  if (callRuntime.activeAttempt) callRuntime.activeAttempt.cancelled = true;
  callRuntime.activeAttempt = null;
  callRuntime.accepting = false;
  callRuntime.switchingCamera = false;
  callRuntime.earlySignals = [];
  const current = callRuntime.session;
  callRuntime.session = null;
  if (current?.disconnectTimer) clearTimeout(current.disconnectTimer);
  current?.detachRemote?.();
  current?.removeDeviceListener?.();
  const pc = current?.pc;
  if (pc) {
    pc.onicecandidate = null;
    pc.ontrack = null;
    pc.onconnectionstatechange = null;
    pc.close();
  }
  stopStream(current?.localStream ?? null);
  stopRing();
  clearRingTimer();
}

export function goIdle() {
  if (callRuntime.endedTimer) {
    clearTimeout(callRuntime.endedTimer);
    callRuntime.endedTimer = null;
  }
  cleanupMedia();
  resetCallStore();
}

export function presentEnded(reason: CallEndReason) {
  const state = callStore.get();
  if (state.phase === "idle" || state.phase === "ended") return;
  if (state.phase === "incoming") {
    goIdle();
    return;
  }
  cleanupMedia();
  patch({
    ...state,
    phase: "ended",
    reason,
    localStream: null,
    remoteStream: null,
    cameraEnabled: false,
  });
  callRuntime.endedTimer = setTimeout(() => {
    callRuntime.endedTimer = null;
    if (callStore.get().phase === "ended") resetCallStore();
  }, endedHoldMs);
}

export function notifyConnectionLost() {
  if (callRuntime.lossNotified) return;
  callRuntime.lossNotified = true;
  toast.error("Connection lost");
}
