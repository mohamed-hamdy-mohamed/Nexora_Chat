import { useEffect, useRef, useState, type TouchEvent } from "react";
import toast from "react-hot-toast";
import type { ChatMessage } from "../../../types";
import { setReplyDraft } from "../../../lib/reply-draft";
import { getMessageActions } from "../lib/message-actions";
import type { MessageActionItem } from "../message-actions-menu";
import { useLongPress } from "./use-long-press";
import {
  useDeleteMessage,
  useEditMessage,
  type MessageDeleteScope,
} from "./use-message-mutations";

const swipeThreshold = 52;
const swipeMax = 72;

async function copyMessage(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast.error("Couldn't copy that message.");
  }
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
  }, 500);
}

function blocksSwipe(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest("input, textarea")) return true;
  const button = target.closest("button");
  return Boolean(button?.closest("[data-slot='audio-message-player']"));
}

type BubbleStateOptions = {
  readOnly: boolean;
  senderLabel: string;
};

export function useMessageBubbleState(
  message: ChatMessage,
  { readOnly, senderLabel }: BubbleStateOptions,
) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipeDragging, setSwipeDragging] = useState(false);
  const swipeOrigin = useRef<{
    x: number;
    y: number;
    locked: "x" | "y" | null;
  } | null>(null);
  const swipeOffsetRef = useRef(0);
  const editMutation = useEditMessage(message.conversationId, message.id);
  const deleteMutation = useDeleteMessage(message.conversationId, message.id);
  const isOutgoing = message.direction === "outgoing";
  const actions = getMessageActions(message, { isOutgoing, readOnly });
  const longPress = useLongPress(
    message.type !== "system" && !message.deleted && !editing,
    () => setMenuOpen(true),
  );

  function setOffset(value: number) {
    swipeOffsetRef.current = value;
    setSwipeOffset(value);
  }

  function startReply() {
    if (message.type === "system" || message.deleted || readOnly) return;
    setReplyDraft(message.conversationId, {
      messageId: message.id,
      senderName: senderLabel,
      type: message.type,
      snippet: message.type === "audio" ? "" : message.body.slice(0, 100),
      imageUrl: message.type === "image" ? (message.image?.url ?? null) : null,
    });
  }

  useEffect(() => {
    if (!message.deleted) return;
    setMenuOpen(false);
    setEditing(false);
    setDeleteOpen(false);
    setForwardOpen(false);
  }, [message.deleted]);

  const items: MessageActionItem[] = [
    ...(actions.reply
      ? [{ key: "reply", label: "Reply", onSelect: startReply }]
      : []),
    ...(actions.forward
      ? [
          {
            key: "forward",
            label: "Forward",
            onSelect: () => setForwardOpen(true),
          },
        ]
      : []),
    ...(actions.copy
      ? [
          {
            key: "copy",
            label: "Copy",
            onSelect: () => void copyMessage(message.body),
          },
        ]
      : []),
    ...(actions.edit
      ? [{ key: "edit", label: "Edit", onSelect: () => setEditing(true) }]
      : []),
    {
      key: "delete",
      label: isOutgoing ? "Delete" : "Delete for me",
      danger: true,
      onSelect: () => setDeleteOpen(true),
    },
  ];

  return {
    bubbleRef,
    menuOpen,
    setMenuOpen,
    editing,
    deleteOpen,
    setDeleteOpen,
    forwardOpen,
    setForwardOpen,
    imageOpen,
    setImageOpen,
    isOutgoing,
    isSaving: editMutation.isPending,
    pendingScope: deleteMutation.isPending
      ? (deleteMutation.variables ?? null)
      : null,
    canDeleteForEveryone: actions.deleteForEveryone,
    canReply: actions.reply,
    swipeOffset,
    swipeDragging,
    bubbleHandlers: {
      onTouchStart(event: TouchEvent<HTMLDivElement>) {
        longPress.onTouchStart(event);
        swipeOrigin.current = null;
        if (!actions.reply || event.touches.length !== 1) return;
        if (blocksSwipe(event.target)) return;
        const touch = event.touches[0];
        if (!touch) return;
        swipeOrigin.current = {
          x: touch.clientX,
          y: touch.clientY,
          locked: null,
        };
      },
      onTouchMove(event: TouchEvent<HTMLDivElement>) {
        longPress.onTouchMove(event);
        const origin = swipeOrigin.current;
        const touch = event.touches[0];
        if (!origin || !touch || event.touches.length !== 1) return;
        const dx = touch.clientX - origin.x;
        const dy = touch.clientY - origin.y;
        if (!origin.locked) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          origin.locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        }
        if (origin.locked !== "x") return;
        setSwipeDragging(true);
        setOffset(Math.min(swipeMax, Math.max(0, dx)));
      },
      onTouchEnd() {
        longPress.onTouchEnd();
        const offset = swipeOffsetRef.current;
        const shouldReply =
          swipeOrigin.current?.locked === "x" && offset >= swipeThreshold;
        swipeOrigin.current = null;
        if (offset > 8) suppressNextClick();
        setSwipeDragging(false);
        setOffset(0);
        if (shouldReply) startReply();
      },
      onTouchCancel() {
        longPress.onTouchCancel();
        swipeOrigin.current = null;
        setSwipeDragging(false);
        setOffset(0);
      },
      onContextMenu: longPress.onContextMenu,
    },
    items,
    startReply,
    saveEdit(text: string) {
      editMutation.mutate(text, { onSuccess: () => setEditing(false) });
    },
    cancelEdit() {
      setEditing(false);
    },
    removeMessage(scope: MessageDeleteScope) {
      if (deleteMutation.isPending) return;
      deleteMutation.mutate(scope, { onSuccess: () => setDeleteOpen(false) });
    },
  };
}
