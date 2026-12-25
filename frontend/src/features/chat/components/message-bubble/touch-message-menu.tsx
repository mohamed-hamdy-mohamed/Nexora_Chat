import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const pad = 8;
const gap = 8;

export type TouchMessageAction = {
  key: string;
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  dividerBefore?: boolean;
  onSelect: () => void;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor: RefObject<HTMLDivElement | null>;
  isOutgoing: boolean;
  items: readonly TouchMessageAction[];
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function TouchMessageMenu({
  open,
  onOpenChange,
  anchor,
  isOutgoing,
  items,
}: Props) {
  const menuRef = useRef<HTMLDivElement>(null);
  const cloneHostRef = useRef<HTMLDivElement>(null);
  const pushedRef = useRef(false);
  const [bubbleRect, setBubbleRect] = useState<DOMRect | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    if (!open) {
      setBubbleRect(null);
      setCoords(null);
      return;
    }
    const bubble = anchor.current;
    if (bubble) setBubbleRect(bubble.getBoundingClientRect());
  }, [anchor, open]);

  useLayoutEffect(() => {
    const host = cloneHostRef.current;
    const bubble = anchor.current;
    if (!open || !host || !bubble || !bubbleRect) return;
    const clone = bubble.cloneNode(true) as HTMLDivElement;
    clone.removeAttribute("data-message-id");
    clone.style.transform = "";
    host.replaceChildren(clone);
  }, [anchor, bubbleRect, open]);

  useLayoutEffect(() => {
    if (!open || !bubbleRect || !menuRef.current) return;
    const menu = menuRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const below = vh - bubbleRect.bottom - pad;
    const above = bubbleRect.top - pad;
    const placeBelow = below >= menu.height + gap || below >= above;
    const top = placeBelow
      ? clamp(bubbleRect.bottom + gap, pad, vh - menu.height - pad)
      : clamp(bubbleRect.top - gap - menu.height, pad, vh - menu.height - pad);
    const aligned = isOutgoing
      ? bubbleRect.right - menu.width
      : bubbleRect.left;
    setCoords({ top, left: clamp(aligned, pad, vw - menu.width - pad) });
  }, [bubbleRect, isOutgoing, items, open]);

  useEffect(() => {
    if (!open) {
      if (pushedRef.current) {
        pushedRef.current = false;
        if (window.history.state?.chatMessageTouchMenu) window.history.back();
      }
      return;
    }
    if (!pushedRef.current) {
      window.history.pushState(
        { ...(window.history.state ?? {}), chatMessageTouchMenu: true },
        "",
      );
      pushedRef.current = true;
    }
    const onPopState = () => {
      pushedRef.current = false;
      onOpenChange(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[var(--z-overlay)]">
      <button
        type="button"
        aria-label="Close message actions"
        className="absolute inset-0 bg-black/45"
        onClick={() => onOpenChange(false)}
      />
      {bubbleRect ? (
        <div
          ref={cloneHostRef}
          aria-hidden="true"
          className="pointer-events-none fixed z-[1] overflow-hidden rounded-[var(--radius-bubble)] shadow-lg ring-2 ring-white/35"
          style={{
            top: bubbleRect.top,
            left: bubbleRect.left,
            width: bubbleRect.width,
            height: bubbleRect.height,
          }}
        />
      ) : null}
      <div
        ref={menuRef}
        role="menu"
        aria-label="Message actions"
        className={cn(
          "absolute z-[2] w-[min(16.5rem,calc(100vw-1rem))] overflow-hidden rounded-2xl border border-border/60 bg-surface/80 py-1 text-foreground shadow-lg backdrop-blur-xl select-none [-webkit-user-select:none] [-webkit-touch-callout:none] dark:border-white/10 dark:bg-surface/70",
          coords ? "opacity-100" : "opacity-0",
        )}
        style={{ top: coords?.top ?? 0, left: coords?.left ?? 0 }}
      >
        {items.map((item) => (
          <div key={item.key}>
            {item.dividerBefore ? (
              <div className="mx-3 my-1 h-px bg-border dark:bg-white/10" />
            ) : null}
            <button
              type="button"
              role="menuitem"
              className={cn(
                "flex h-12 w-full items-center gap-3 px-4 text-left text-sm outline-none select-none [-webkit-user-select:none] [-webkit-touch-callout:none] hover:bg-foreground/5",
                item.danger ? "text-destructive" : "text-foreground",
              )}
              onClick={item.onSelect}
            >
              <item.icon aria-hidden="true" className="size-5 shrink-0" />
              {item.label}
            </button>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}
