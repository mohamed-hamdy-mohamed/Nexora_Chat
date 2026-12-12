import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { VideoOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { StreamVideo } from "./stream-video";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

type LocalPreviewProps = {
  stream: MediaStream;
  epoch: number;
  mirrored: boolean;
  cameraEnabled: boolean;
};

export function LocalPreview({
  stream,
  epoch,
  mirrored,
  cameraEnabled,
}: LocalPreviewProps) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = {
      dx: event.clientX - rect.left,
      dy: event.clientY - rect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const parent = event.currentTarget.parentElement;
    if (!parent) return;
    const bounds = parent.getBoundingClientRect();
    const width = event.currentTarget.offsetWidth;
    const height = event.currentTarget.offsetHeight;
    setPoint({
      x: clamp(
        event.clientX - bounds.left - drag.current.dx,
        8,
        Math.max(8, bounds.width - width - 8),
      ),
      y: clamp(
        event.clientY - bounds.top - drag.current.dy,
        8,
        Math.max(8, bounds.height - height - 8),
      ),
    });
  }

  return (
    <div
      aria-label="Your camera"
      className={cn(
        "absolute z-20 aspect-[3/4] w-28 touch-none overflow-hidden rounded-2xl shadow-lg ring-1 ring-white/25 select-none sm:w-36",
        point ? "cursor-grabbing" : "top-20 right-4 cursor-grab",
      )}
      style={point ? { left: point.x, top: point.y } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      <StreamVideo
        stream={stream}
        epoch={epoch}
        muted
        mirrored={mirrored}
        className="pointer-events-none size-full"
      />
      {cameraEnabled ? null : (
        <div className="absolute inset-0 flex items-center justify-center bg-neutral-900">
          <VideoOff aria-hidden="true" className="size-6 text-white" />
        </div>
      )}
    </div>
  );
}
