import toast from "react-hot-toast";
import type { Attempt } from "./call-store";
import {
  callRuntime,
  isLive,
  liveState,
  patch,
  stopStream,
} from "./call-store";

function isPermissionError(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  return (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  );
}

export function toastMediaError(error: unknown, video: boolean) {
  if (isPermissionError(error)) {
    toast.error(
      video
        ? "Camera and microphone are blocked. Allow them for this site in your browser settings, then try again."
        : "Microphone is blocked. Allow it for this site in your browser settings, then try again.",
    );
    return;
  }
  const name = error instanceof Error ? error.name : "";
  if (name === "NotFoundError" || name === "NotReadableError") {
    toast.error(
      video
        ? "No camera or microphone is available."
        : "No microphone is available.",
    );
    return;
  }
  toast.error(
    video
      ? "Couldn't access the camera or microphone."
      : "Couldn't access the microphone.",
  );
}

export async function captureMedia(video: boolean) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException("Media devices are unavailable.", "SecurityError");
  }
  return navigator.mediaDevices.getUserMedia({
    audio: true,
    video: video ? { facingMode: { ideal: "user" } } : false,
  });
}

export async function listCameraIds() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const devices = await navigator.mediaDevices.enumerateDevices();
  const ids = devices
    .filter((device) => device.kind === "videoinput" && device.deviceId)
    .map((device) => device.deviceId);
  return [...new Set(ids)];
}

function watchCameras(attempt: Attempt) {
  const media = navigator.mediaDevices;
  const current = callRuntime.session;
  if (!media || !current) return;
  const onChange = () => {
    void listCameraIds()
      .then((ids) => {
        if (!isLive(attempt)) return;
        const state = liveState();
        if (
          !state ||
          state.phase === "ended" ||
          state.cameraCount === ids.length
        ) {
          return;
        }
        patch({ ...state, cameraCount: ids.length });
      })
      .catch(() => undefined);
  };
  media.addEventListener("devicechange", onChange);
  current.removeDeviceListener = () => {
    media.removeEventListener("devicechange", onChange);
  };
}

export function ensureSession(attempt: Attempt, localStream: MediaStream) {
  callRuntime.session = {
    attempt,
    pc: null,
    localStream,
    pendingCandidates: [],
    remoteReady: false,
    signalingOpen: false,
    fallbackRemote: null,
    disconnectTimer: null,
    detachRemote: null,
    removeDeviceListener: null,
  };
  watchCameras(attempt);
}

export function toggleMute() {
  const state = liveState();
  if (!state || state.phase === "incoming" || state.phase === "ended") return;
  const muted = !state.muted;
  state.localStream?.getAudioTracks().forEach((track) => {
    track.enabled = !muted;
  });
  patch({ ...state, muted });
}

export function toggleCamera() {
  const state = liveState();
  if (
    !state ||
    !state.video ||
    state.phase === "incoming" ||
    state.phase === "ended"
  ) {
    return;
  }
  const cameraEnabled = !state.cameraEnabled;
  state.localStream?.getVideoTracks().forEach((track) => {
    track.enabled = cameraEnabled;
  });
  patch({ ...state, cameraEnabled });
}

export async function switchCamera() {
  const state = liveState();
  const active = callRuntime.session;
  if (
    callRuntime.switchingCamera ||
    !active?.localStream ||
    !state?.video ||
    state.cameraCount < 2 ||
    state.phase === "incoming" ||
    state.phase === "ended"
  ) {
    return;
  }
  const attempt = callRuntime.activeAttempt;
  if (!attempt) return;
  callRuntime.switchingCamera = true;
  const currentTrack = active.localStream.getVideoTracks()[0];
  const currentId = currentTrack?.getSettings().deviceId;
  let newTrack: MediaStreamTrack | undefined;
  try {
    const ids = await listCameraIds();
    if (!isLive(attempt) || ids.length < 2) {
      const latest = liveState();
      if (latest && latest.cameraCount !== ids.length) {
        patch({ ...latest, cameraCount: ids.length });
      }
      return;
    }
    const index = ids.indexOf(currentId ?? "");
    const nextId = ids[(index + 1) % ids.length];
    const fresh = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { deviceId: { exact: nextId } },
    });
    newTrack = fresh.getVideoTracks()[0];
    const afterCapture = callRuntime.session;
    if (!newTrack || !isLive(attempt) || !afterCapture?.localStream) {
      stopStream(fresh);
      return;
    }
    fresh.removeTrack(newTrack);
    stopStream(fresh);
    const enabled = liveState()?.cameraEnabled ?? true;
    newTrack.enabled = enabled;
    const sender = afterCapture.pc
      ?.getSenders()
      .find((item) => item.track?.kind === "video");
    if (sender) await sender.replaceTrack(newTrack);
    const afterReplace = callRuntime.session;
    if (!isLive(attempt) || !afterReplace?.localStream) {
      newTrack.stop();
      return;
    }
    if (currentTrack) {
      afterReplace.localStream.removeTrack(currentTrack);
      currentTrack.stop();
    }
    afterReplace.localStream.addTrack(newTrack);
    const facing = newTrack.getSettings().facingMode;
    const latest = liveState();
    if (!latest) return;
    patch({
      ...latest,
      mirrored: facing !== "environment",
      previewEpoch: latest.previewEpoch + 1,
      cameraCount: ids.length,
      localStream: afterReplace.localStream,
    });
  } catch (error: unknown) {
    if (
      newTrack &&
      !callRuntime.session?.localStream?.getVideoTracks().includes(newTrack)
    ) {
      newTrack.stop();
    }
    if (isLive(attempt)) toastMediaError(error, true);
  } finally {
    callRuntime.switchingCamera = false;
  }
}
