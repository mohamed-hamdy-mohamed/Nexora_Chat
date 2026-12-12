import { useEffect, useRef, useState } from "react";
import type { CallEndReason, CallState } from "../types/types";
import { cancelCall, endCall } from "../utils/call-controller";
import { switchCamera, toggleCamera, toggleMute } from "../utils/call-media";
import { useCallStore } from "../utils/call-store";
import { CallCenterStage } from "./call-center-stage";
import { CallControls } from "./call-controls";
import { CallVideoHeader } from "./call-video-header";
import { CallVideoPlaceholder } from "./call-video-placeholder";
import { LocalPreview } from "./local-preview";
import { RemoteAudio } from "./remote-audio";
import { StreamVideo } from "./stream-video";

const fadeAfterMs = 4000;

type ActiveCall = Extract<
  CallState,
  { phase: "calling" | "connecting" | "connected" | "ended" }
>;

function displayName(username: string) {
  const trimmed = username.trim();
  return trimmed || "Someone";
}

function endedLabel(reason: CallEndReason) {
  switch (reason) {
    case "declined":
      return "Call declined";
    case "cancelled":
      return "Call cancelled";
    case "missed":
      return "No answer";
    case "dropped":
      return "Connection lost";
    default:
      return "Call ended";
  }
}

function formatDuration(connectedAt: number, now: number) {
  const total = Math.max(0, Math.floor((now - connectedAt) / 1000));
  const seconds = total % 60;
  const minutes = Math.floor(total / 60) % 60;
  const hours = Math.floor(total / 3600);
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) return `${hours}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

function useCallClock(connectedAt: number | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (connectedAt == null) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [connectedAt]);

  if (connectedAt == null) return null;
  return formatDuration(connectedAt, now);
}

function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = () => {
      if (cancelled || document.visibilityState !== "visible") return;
      void navigator.wakeLock
        .request("screen")
        .then((sentinel) => {
          if (cancelled) {
            void sentinel.release().catch(() => undefined);
            return;
          }
          lock = sentinel;
        })
        .catch(() => {
          lock = null;
        });
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") request();
    };

    request();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void lock?.release().catch(() => undefined);
    };
  }, [enabled]);
}

function useControlVisibility(fade: boolean) {
  const [visible, setVisible] = useState(true);
  const barRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!fade) {
      setVisible(true);
      return;
    }
    setVisible(true);
    timer.current = setTimeout(() => {
      setVisible(false);
    }, fadeAfterMs);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [fade]);

  function poke() {
    setVisible(true);
    if (!fade) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setVisible(false);
    }, fadeAfterMs);
  }

  return { visible: !fade || visible, poke, barRef };
}

function statusText(state: ActiveCall, clock: string | null) {
  if (state.phase === "calling") {
    return state.callId ? "Ringing..." : "Calling...";
  }
  if (state.phase === "connecting") return "Connecting...";
  if (state.phase === "connected") return clock ?? "00:00";
  if (state.phase === "ended") return endedLabel(state.reason);
  return "Call ended";
}

export function CallScreen() {
  const state = useCallStore();
  const phase = state.phase;
  const video = phase === "idle" ? false : state.video;
  const connectedAt = phase === "connected" ? state.connectedAt : null;
  const clock = useCallClock(connectedAt);
  const onStage = phase !== "idle" && phase !== "incoming";
  const videoStage = onStage && video && phase !== "ended";
  const fadeControls = videoStage && phase === "connected";
  useWakeLock(phase === "connecting" || phase === "connected");
  const controls = useControlVisibility(fadeControls);
  const endRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const showControls = onStage && phase !== "ended";

  useEffect(() => {
    if (!showControls) return;
    if (videoStage) dialogRef.current?.focus();
    else endRef.current?.focus();
  }, [showControls, videoStage]);

  if (phase === "idle" || phase === "incoming") return null;

  const name = displayName(state.peer.username);
  const status = statusText(state, clock);
  const liveStatus = state.phase !== "connected";
  const remoteVisible = Boolean(state.remoteStream) && !state.remoteCameraOff;
  const localFull =
    videoStage &&
    !state.remoteStream &&
    state.cameraEnabled &&
    Boolean(state.localStream);
  const showPip =
    videoStage && Boolean(state.localStream) && Boolean(state.remoteStream);
  const endLabel = state.phase === "calling" ? "Cancel call" : "End call";

  function hangUp() {
    if (state.phase === "calling") cancelCall();
    else endCall();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${state.video ? "Video" : "Voice"} call with ${name}`}
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[var(--z-modal)] overflow-hidden bg-neutral-950 text-white outline-none"
      onPointerDown={controls.poke}
      onMouseMove={controls.poke}
    >
      <RemoteAudio stream={state.remoteStream} />
      {videoStage && remoteVisible ? (
        <StreamVideo
          stream={state.remoteStream}
          epoch={0}
          muted
          className="absolute inset-0 size-full"
        />
      ) : null}
      {localFull && state.localStream ? (
        <StreamVideo
          stream={state.localStream}
          epoch={state.previewEpoch}
          muted
          mirrored={state.mirrored}
          className="absolute inset-0 size-full"
        />
      ) : null}
      {videoStage && !remoteVisible && !localFull ? (
        <CallVideoPlaceholder
          name={name}
          avatarUrl={state.peer.avatarUrl}
          pulse={state.phase === "calling"}
        />
      ) : null}
      {showPip && state.localStream ? (
        <LocalPreview
          stream={state.localStream}
          epoch={state.previewEpoch}
          mirrored={state.mirrored}
          cameraEnabled={state.cameraEnabled}
        />
      ) : null}
      {videoStage ? (
        <CallVideoHeader name={name} status={status} live={liveStatus} />
      ) : (
        <CallCenterStage
          name={name}
          avatarUrl={state.peer.avatarUrl}
          pulse={state.phase === "calling"}
          status={status}
          live={liveStatus}
        />
      )}
      {showControls ? (
        <CallControls
          video={state.video}
          muted={state.muted}
          cameraEnabled={state.cameraEnabled}
          cameraCount={state.cameraCount}
          endLabel={endLabel}
          hidden={fadeControls && !controls.visible}
          barRef={controls.barRef}
          endRef={endRef}
          onMute={toggleMute}
          onCamera={toggleCamera}
          onSwitchCamera={() => {
            void switchCamera();
          }}
          onEnd={hangUp}
        />
      ) : null}
    </div>
  );
}
