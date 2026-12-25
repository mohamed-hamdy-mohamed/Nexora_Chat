import {
  useEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";

const longPressMs = 450;
const moveCancelPx = 10;

function isTouchPointer(pointerType: string) {
  return pointerType === "touch" || pointerType === "pen";
}

export function useLongPress(enabled: boolean, onLongPress: () => void) {
  const timerRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const onLongPressRef = useRef(onLongPress);
  const enabledRef = useRef(enabled);
  const scrollTargetRef = useRef<HTMLElement | null>(null);
  const cancelledByMoveRef = useRef(false);
  const firedRef = useRef(false);

  function detachScrollListener() {
    const scrollTarget = scrollTargetRef.current;
    if (!scrollTarget) return;
    scrollTarget.removeEventListener("scroll", clearTimer);
    scrollTargetRef.current = null;
  }

  function clearTimer() {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    originRef.current = null;
    detachScrollListener();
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

  function fire() {
    if (!enabledRef.current || firedRef.current) return;
    firedRef.current = true;
    cancelledByMoveRef.current = false;
    clearTimer();
    suppressNextClick();
    onLongPressRef.current();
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
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      firedRef.current = false;
      cancelledByMoveRef.current = false;
      clearTimer();
      if (!enabledRef.current || !isTouchPointer(event.pointerType)) return;
      originRef.current = { x: event.clientX, y: event.clientY };
      const scroller = event.currentTarget.closest(
        "[data-slot='message-list']",
      );
      if (scroller instanceof HTMLElement) {
        scrollTargetRef.current = scroller;
        scroller.addEventListener("scroll", clearTimer, { passive: true });
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        fire();
      }, longPressMs);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const origin = originRef.current;
      if (!origin) return;
      if (
        Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >
        moveCancelPx
      ) {
        cancelledByMoveRef.current = true;
        clearTimer();
      }
    },
    onPointerUp: clearTimer,
    onPointerCancel: clearTimer,
    onContextMenu(event: MouseEvent<HTMLDivElement>) {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (!coarse) return;
      event.preventDefault();
      if (!enabledRef.current || cancelledByMoveRef.current) {
        clearTimer();
        return;
      }
      fire();
    },
  };
}
