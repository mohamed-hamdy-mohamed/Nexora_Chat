import type { RefObject } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  SwitchCamera,
  Video,
  VideoOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

const controlClassName =
  "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const discClassName =
  "inline-flex size-14 items-center justify-center rounded-full bg-white/15 hover:bg-white/25";

type CallControlsProps = {
  video: boolean;
  muted: boolean;
  cameraEnabled: boolean;
  cameraCount: number;
  endLabel: string;
  hidden: boolean;
  barRef: RefObject<HTMLDivElement | null>;
  endRef: RefObject<HTMLButtonElement | null>;
  onMute: () => void;
  onCamera: () => void;
  onSwitchCamera: () => void;
  onEnd: () => void;
};

export function CallControls({
  video,
  muted,
  cameraEnabled,
  cameraCount,
  endLabel,
  hidden,
  barRef,
  endRef,
  onMute,
  onCamera,
  onSwitchCamera,
  onEnd,
}: CallControlsProps) {
  const muteLabel = muted ? "Unmute microphone" : "Mute microphone";
  const cameraLabel = cameraEnabled ? "Turn camera off" : "Turn camera on";

  return (
    <div
      ref={barRef}
      inert={hidden ? true : undefined}
      className={cn(
        "absolute inset-x-0 bottom-0 z-30 flex items-end justify-center gap-3 bg-gradient-to-t from-black/75 to-transparent px-4 pt-16 pb-[max(1.25rem,env(safe-area-inset-bottom))] motion-safe:transition-opacity motion-safe:duration-300 sm:gap-5",
        hidden ? "pointer-events-none opacity-0" : "opacity-100",
      )}
    >
      <button
        type="button"
        className={controlClassName}
        aria-pressed={muted}
        aria-label={muteLabel}
        onClick={onMute}
      >
        <span className={discClassName}>
          {muted ? (
            <MicOff aria-hidden="true" className="size-6" />
          ) : (
            <Mic aria-hidden="true" className="size-6" />
          )}
        </span>
        <span className="text-xs" aria-hidden="true">
          {muted ? "Unmute" : "Mute"}
        </span>
      </button>
      {video ? (
        <button
          type="button"
          className={controlClassName}
          aria-pressed={cameraEnabled}
          aria-label={cameraLabel}
          onClick={onCamera}
        >
          <span className={discClassName}>
            {cameraEnabled ? (
              <Video aria-hidden="true" className="size-6" />
            ) : (
              <VideoOff aria-hidden="true" className="size-6" />
            )}
          </span>
          <span className="text-xs" aria-hidden="true">
            Camera
          </span>
        </button>
      ) : null}
      {video && cameraCount > 1 ? (
        <button
          type="button"
          className={controlClassName}
          aria-label="Switch camera"
          onClick={onSwitchCamera}
        >
          <span className={discClassName}>
            <SwitchCamera aria-hidden="true" className="size-6" />
          </span>
          <span className="text-xs" aria-hidden="true">
            Flip
          </span>
        </button>
      ) : null}
      <button
        ref={endRef}
        type="button"
        className={controlClassName}
        aria-label={endLabel}
        onClick={onEnd}
      >
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600">
          <PhoneOff aria-hidden="true" className="size-6" />
        </span>
        <span className="text-xs" aria-hidden="true">
          {endLabel === "Cancel call" ? "Cancel" : "End"}
        </span>
      </button>
    </div>
  );
}
