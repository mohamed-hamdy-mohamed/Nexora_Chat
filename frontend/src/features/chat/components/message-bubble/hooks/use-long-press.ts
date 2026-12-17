import { useEffect, useRef, type MouseEvent, type TouchEvent } from "react";

const longPressMs = 500;

export function useLongPress(enabled: boolean, onLongPress: () => void) {
  const timerRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const onLongPressRef = useRef(onLongPress);
  const enabledRef = useRef(enabled);

  function clearTimer() {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    originRef.current = null;
  }

  function suppressNextClick() {
    const stopNextClick = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      window.clearTimeout(timeout);
    };
    document.addEventListener("click", stopNextClick, {
      capture: true,
      once: true,
    });
    const timeout = window.setTimeout(() => {
      document.removeEventListener("click", stopNextClick, true);
    }, 700);
  }

  useEffect(() => {
    onLongPressRef.current = onLongPress;
    enabledRef.current = enabled;
  }, [enabled, onLongPress]);

  useEffect(() => clearTimer, []);
  useEffect(() => {
    if (!enabled) clearTimer();
  }, [enabled]);

  return {
    onTouchStart(event: TouchEvent<HTMLDivElement>) {
      clearTimer();
      if (!enabledRef.current || event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (!touch) return;
      originRef.current = { x: touch.clientX, y: touch.clientY };
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        originRef.current = null;
        if (!enabledRef.current) return;
        suppressNextClick();
        onLongPressRef.current();
      }, longPressMs);
    },
    onTouchMove(event: TouchEvent<HTMLDivElement>) {
      const origin = originRef.current;
      const touch = event.touches[0];
      if (!origin || !touch || event.touches.length !== 1) {
        clearTimer();
        return;
      }
      if (
        Math.abs(touch.clientX - origin.x) > 10 ||
        Math.abs(touch.clientY - origin.y) > 10
      ) {
        clearTimer();
      }
    },
    onTouchEnd: clearTimer,
    onTouchCancel: clearTimer,
    onContextMenu(event: MouseEvent<HTMLDivElement>) {
      if (!enabledRef.current) return;
      if (!window.matchMedia("(pointer: coarse)").matches) return;
      event.preventDefault();
      clearTimer();
      suppressNextClick();
      onLongPressRef.current();
    },
  };
}
