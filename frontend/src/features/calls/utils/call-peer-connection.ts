import { fetchIceServers } from "../api/api";
import type { Attempt } from "./call-store";
import {
  callRuntime,
  isLive,
  liveState,
  notifyConnectionLost,
  patch,
  presentEnded,
} from "./call-store";
import { emitSignal } from "../realtime/call-signaling";

const connectionGraceMs = 8000;
const remoteMuteDelayMs = 400;

function publishRemote(stream: MediaStream, attempt: Attempt) {
  if (!isLive(attempt)) return;
  const state = liveState();
  if (!state || state.phase === "ended") return;
  if (state.remoteStream !== stream) {
    patch({ ...state, remoteStream: stream });
  }
  watchRemoteCamera(stream, attempt);
}

function watchRemoteCamera(stream: MediaStream, attempt: Attempt) {
  const current = callRuntime.session;
  current?.detachRemote?.();
  if (!current) return;
  const track = stream.getVideoTracks()[0];
  if (!track) {
    const state = liveState();
    if (state && state.video && !state.remoteCameraOff) {
      patch({ ...state, remoteCameraOff: true });
    }
    current.detachRemote = null;
    return;
  }

  let muteTimer: ReturnType<typeof setTimeout> | null = null;
  const publish = (off: boolean) => {
    if (!isLive(attempt)) return;
    const state = liveState();
    if (!state || state.phase === "ended" || state.remoteCameraOff === off)
      return;
    patch({ ...state, remoteCameraOff: off });
  };
  const apply = () => {
    const off = track.muted || track.readyState === "ended";
    if (muteTimer) clearTimeout(muteTimer);
    if (!off) {
      publish(false);
      return;
    }
    muteTimer = setTimeout(() => publish(true), remoteMuteDelayMs);
  };
  track.addEventListener("mute", apply);
  track.addEventListener("unmute", apply);
  track.addEventListener("ended", apply);
  current.detachRemote = () => {
    track.removeEventListener("mute", apply);
    track.removeEventListener("unmute", apply);
    track.removeEventListener("ended", apply);
    if (muteTimer) clearTimeout(muteTimer);
  };
  apply();
}

function clearDisconnectTimer() {
  const current = callRuntime.session;
  if (!current?.disconnectTimer) return;
  clearTimeout(current.disconnectTimer);
  current.disconnectTimer = null;
}

function armDisconnectTimer(
  pc: RTCPeerConnection,
  attempt: Attempt,
  callId: string,
) {
  const current = callRuntime.session;
  if (!current || current.disconnectTimer) return;
  current.disconnectTimer = setTimeout(() => {
    const active = callRuntime.session;
    if (!active || active.attempt !== attempt) return;
    active.disconnectTimer = null;
    const connection = pc.connectionState;
    if (
      connection !== "failed" &&
      connection !== "disconnected" &&
      connection !== "closed"
    ) {
      return;
    }
    loseConnection(callId, attempt);
  }, connectionGraceMs);
}

export function loseConnection(callId: string, attempt: Attempt) {
  if (!isLive(attempt)) return;
  const state = liveState();
  if (!state || state.callId !== callId) return;
  if (state.phase !== "connecting" && state.phase !== "connected") return;
  notifyConnectionLost();
  callRuntime.socket?.emit("call:end", { callId });
  presentEnded("dropped");
}

export function wirePeerConnection(
  pc: RTCPeerConnection,
  attempt: Attempt,
  callId: string,
) {
  pc.onicecandidate = (event) => {
    if (!event.candidate || !isLive(attempt)) return;
    emitSignal({
      callId,
      type: "candidate",
      data: event.candidate.toJSON(),
    });
  };
  pc.ontrack = (event) => {
    const current = callRuntime.session;
    if (!isLive(attempt) || !current) return;
    const [remote] = event.streams;
    if (remote) {
      publishRemote(remote, attempt);
      return;
    }
    const fallback = current.fallbackRemote ?? new MediaStream();
    current.fallbackRemote = fallback;
    if (event.track && !fallback.getTracks().includes(event.track)) {
      fallback.addTrack(event.track);
    }
    publishRemote(fallback, attempt);
  };
  pc.onconnectionstatechange = () => {
    if (!isLive(attempt) || callRuntime.session?.pc !== pc) return;
    if (pc.connectionState === "connected") {
      clearDisconnectTimer();
      const state = liveState();
      if (!state || state.callId !== callId) return;
      if (state.phase === "connecting" || state.phase === "calling") {
        patch({ ...state, phase: "connected", connectedAt: Date.now() });
      }
      return;
    }
    if (
      pc.connectionState === "failed" ||
      pc.connectionState === "disconnected" ||
      pc.connectionState === "closed"
    ) {
      armDisconnectTimer(pc, attempt, callId);
      return;
    }
    clearDisconnectTimer();
  };
}

export async function createPeerConnection(localStream: MediaStream) {
  const iceServers = await fetchIceServers();
  const pc = new RTCPeerConnection({ iceServers });
  for (const track of localStream.getTracks()) {
    pc.addTrack(track, localStream);
  }
  return pc;
}
