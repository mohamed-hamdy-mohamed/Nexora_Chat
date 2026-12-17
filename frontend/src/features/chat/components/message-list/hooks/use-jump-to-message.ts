import type { RefObject } from "react";
import toast from "react-hot-toast";
import { findMessageElement } from "../lib/message-helpers";
import type {
  FlashMessage,
  LoadOlderMessages,
  PendingJump,
} from "./use-message-scroll";

const maxOlderPageAttempts = 5;
const maxPaintAttempts = 20;
const paintAttemptDelayMs = 40;
const highlightMs = 1500;
const stickPauseMs = 1600;

type JumpToMessageOptions = {
  conversationId: string;
  hasMore: boolean;
  onLoadMore?: LoadOlderMessages;
  scrollerRef: RefObject<HTMLDivElement | null>;
  pendingJumpRef: RefObject<PendingJump | null>;
  pauseStickUntilRef: RefObject<number>;
  flashMessageRef: RefObject<FlashMessage>;
};

type JumpToMessage = {
  jumpToMessage: (messageId: string) => Promise<void>;
};

export function useJumpToMessage({
  conversationId,
  hasMore,
  onLoadMore,
  scrollerRef,
  pendingJumpRef,
  pauseStickUntilRef,
  flashMessageRef,
}: JumpToMessageOptions): JumpToMessage {
  function flashMessage(element: HTMLElement) {
    pauseStickUntilRef.current = Date.now() + stickPauseMs;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    element.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
    if (reduceMotion) {
      const previous = element.style.boxShadow;
      element.style.boxShadow = "0 0 0 2px var(--accent)";
      window.setTimeout(() => {
        element.style.boxShadow = previous;
      }, highlightMs);
      return;
    }
    element.animate(
      [
        { boxShadow: "0 0 0 3px var(--accent)" },
        { boxShadow: "0 0 0 0px transparent" },
      ],
      { duration: highlightMs, easing: "ease-out" },
    );
  }

  flashMessageRef.current = flashMessage;

  async function waitForJump(messageId: string) {
    for (let attempt = 0; attempt < maxPaintAttempts; attempt += 1) {
      if (pendingJumpRef.current?.id !== messageId) return true;
      await new Promise((resolve) => {
        window.setTimeout(resolve, paintAttemptDelayMs);
      });
    }
    return pendingJumpRef.current?.id !== messageId;
  }

  async function jumpToMessage(messageId: string) {
    const existing = findMessageElement(scrollerRef.current, messageId);
    if (existing) {
      flashMessage(existing);
      return;
    }
    if (!hasMore || !onLoadMore) {
      toast.error("Message not available");
      return;
    }

    pendingJumpRef.current = { id: messageId, conversationId };
    let more = true;
    try {
      for (
        let attempt = 0;
        attempt < maxOlderPageAttempts && more;
        attempt += 1
      ) {
        const result = await onLoadMore();
        if (pendingJumpRef.current?.id !== messageId) return;
        if (result.ids.has(messageId)) {
          const found = await waitForJump(messageId);
          if (found) return;
          break;
        }
        more = result.hasNextPage;
      }
    } catch {
      if (pendingJumpRef.current?.id === messageId) {
        pendingJumpRef.current = null;
      }
      toast.error("Message not available");
      return;
    }

    if (pendingJumpRef.current?.id !== messageId) return;
    pendingJumpRef.current = null;
    const node = scrollerRef.current;
    if (node) node.scrollTop = node.scrollHeight;
    toast.error("Message not available");
  }

  return { jumpToMessage };
}
