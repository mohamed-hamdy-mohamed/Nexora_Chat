import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ChatMessage } from "../../../types";
import {
  findMessageElement,
  hasNewMessageId,
  isOlderMessagesPrepended,
} from "../lib/message-helpers";

export type OlderMessagesPage = {
  hasNextPage: boolean;
  ids: ReadonlySet<string>;
};

export type LoadOlderMessages = () => Promise<OlderMessagesPage>;

export type PendingJump = {
  id: string;
  conversationId: string;
};

export type FlashMessage = (element: HTMLElement) => void;

type VisibleMessageAnchor = {
  conversationId: string;
  messageCount: number;
  firstMessageId: string | null;
  messageId: string;
  offsetFromTop: number;
};

type MessageScrollOptions = {
  conversationId: string;
  messages: readonly ChatMessage[];
  anotherUserIsTyping: boolean;
  groupTypingLabel: string | null;
  onLoadMore?: LoadOlderMessages;
};

type MessageScroll = {
  scrollerRef: RefObject<HTMLDivElement | null>;
  pauseStickUntilRef: RefObject<number>;
  pendingJumpRef: RefObject<PendingJump | null>;
  flashMessageRef: RefObject<FlashMessage>;
  loadOlderMessages: () => Promise<OlderMessagesPage | undefined>;
};

export function useMessageScroll({
  conversationId,
  messages,
  anotherUserIsTyping,
  groupTypingLabel,
  onLoadMore,
}: MessageScrollOptions): MessageScroll {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pauseStickUntilRef = useRef(0);
  const pendingJumpRef = useRef<PendingJump | null>(null);
  const flashMessageRef = useRef<FlashMessage>(() => {});
  const anchorRef = useRef<VisibleMessageAnchor | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const messageCount = messages.length;

  function restoreOlderMessages(node: HTMLDivElement) {
    const anchor = anchorRef.current;
    if (!anchor) return false;
    if (anchor.conversationId !== conversationId) {
      anchorRef.current = null;
      return false;
    }

    const prepended = isOlderMessagesPrepended(
      messagesRef.current,
      anchor.firstMessageId,
    );
    if (!prepended) {
      // The older page has not arrived yet, so leave the current position alone.
      if (messageCount === anchor.messageCount) return true;
      anchorRef.current = null;
      return false;
    }

    anchorRef.current = null;
    const element = findMessageElement(node, anchor.messageId);
    if (!element) return false;

    const containerTop = node.getBoundingClientRect().top;
    const offsetFromTop = element.getBoundingClientRect().top - containerTop;
    node.scrollTop += offsetFromTop - anchor.offsetFromTop;
    return true;
  }

  useLayoutEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;

    const pending = pendingJumpRef.current;
    if (pending && pending.conversationId !== conversationId) {
      pendingJumpRef.current = null;
    } else if (pending?.conversationId === conversationId) {
      anchorRef.current = null;
      const target = findMessageElement(node, pending.id);
      if (target) {
        pendingJumpRef.current = null;
        flashMessageRef.current(target);
      }
      return;
    }

    if (restoreOlderMessages(node)) return;
    if (Date.now() < pauseStickUntilRef.current) return;
    node.scrollTop = node.scrollHeight;
  }, [anotherUserIsTyping, conversationId, groupTypingLabel, messageCount]);

  async function loadOlderMessages() {
    if (!onLoadMore) return undefined;

    const node = scrollerRef.current;
    anchorRef.current = node
      ? captureVisibleAnchor(node, conversationId, messagesRef.current)
      : null;

    try {
      const page = await onLoadMore();
      if (
        anchorRef.current &&
        !hasNewMessageId(messagesRef.current, page.ids)
      ) {
        anchorRef.current = null;
      }
      return page;
    } catch (error) {
      anchorRef.current = null;
      throw error;
    }
  }

  return {
    scrollerRef,
    pauseStickUntilRef,
    pendingJumpRef,
    flashMessageRef,
    loadOlderMessages,
  };
}

function captureVisibleAnchor(
  container: HTMLDivElement,
  conversationId: string,
  messages: readonly ChatMessage[],
): VisibleMessageAnchor | null {
  const containerTop = container.getBoundingClientRect().top;
  const nodes = container.querySelectorAll("[data-message-id]");

  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    const messageId = node.dataset.messageId;
    if (!messageId) continue;

    const rect = node.getBoundingClientRect();
    if (rect.bottom <= containerTop) continue;

    return {
      conversationId,
      messageCount: messages.length,
      firstMessageId: messages[0]?.id ?? null,
      messageId,
      offsetFromTop: rect.top - containerTop,
    };
  }

  return null;
}
