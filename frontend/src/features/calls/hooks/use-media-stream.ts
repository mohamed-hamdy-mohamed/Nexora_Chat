import { useEffect, useRef } from "react";

export function useMediaStream<T extends HTMLMediaElement>(
  stream: MediaStream | null,
  epoch: number,
  muted: boolean,
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.srcObject = stream;
    element.muted = muted;
    if (stream) void element.play().catch(() => undefined);
    return () => {
      element.srcObject = null;
    };
  }, [stream, epoch, muted]);

  return ref;
}
