import { useEffect, useRef, useState } from "react";
import { connectSocket } from "@/shared/socket/socket";

const typingPauseMs = 2000;
const typingHeartbeatMs = 2000;

export function useMessageComposerDraft(conversationId: string) {
  const [draft, setDraft] = useState("");
  const isTypingRef = useRef(false);
  const lastTypingEmitAtRef = useRef(0);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function stopTyping() {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (!isTypingRef.current) return;

    isTypingRef.current = false;
    lastTypingEmitAtRef.current = 0;
    connectSocket().volatile.emit("typing", {
      conversationId,
      isTyping: false,
    });
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    if (value.length === 0) {
      stopTyping();
      return;
    }

    const now = Date.now();
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      lastTypingEmitAtRef.current = now;
      connectSocket().volatile.emit("typing", {
        conversationId,
        isTyping: true,
      });
    } else if (now - lastTypingEmitAtRef.current >= typingHeartbeatMs) {
      lastTypingEmitAtRef.current = now;
      connectSocket().volatile.emit("typing", {
        conversationId,
        isTyping: true,
      });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = null;
      stopTyping();
    }, typingPauseMs);
  }

  useEffect(
    () => () => {
      stopTyping();
    },
    [conversationId],
  );

  return { draft, setDraft, handleDraftChange, stopTyping };
}
