import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { Copy, Forward, ListChecks, Pencil, Reply, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { ChatMessage } from "../../../types";
import {
  clearEditDraft,
  getEditDraft,
  setEditDraft,
  setReplyDraft,
  useEditDraft,
} from "../../../lib/reply-draft";
import {
  canCopyVisibleText,
  copyPlainText,
  getMessageActions,
} from "../lib/message-actions";
import type { MessageActionItem } from "../message-actions-menu";
import type { TouchMessageAction } from "../touch-message-menu";
import { useLongPress } from "./use-long-press";
import {
  useDeleteMessage,
  type MessageDeleteScope,
} from "./use-message-mutations";

const swipeThreshold = 52;
const swipeMax = 72;

async function copyMessage(text: string) {
  try {
    await copyPlainText(text);
    toast.success("Copied");
    return true;
  } catch {
    toast.error("Couldn't copy that message.");
    return false;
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
  selecting?: boolean;
  onEnterSelection?: () => void;
};

export function useMessageBubbleState(
  message: ChatMessage,
  {
    readOnly,
    senderLabel,
    selecting = false,
    onEnterSelection,
  }: BubbleStateOptions,
) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [touchMenuOpen, setTouchMenuOpen] = useState(false);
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
  const deleteMutation = useDeleteMessage(message.conversationId, message.id);
  const isOutgoing = message.direction === "outgoing";
  const actions = getMessageActions(message, { isOutgoing, readOnly });
  const editDraft = useEditDraft(message.conversationId);
  const editing = editDraft?.messageId === message.id;
  const closeTouchMenu = useCallback(() => setTouchMenuOpen(false), []);
  const longPress = useLongPress(
    message.type !== "system" &&
      !message.deleted &&
      !editing &&
      !selecting &&
      !touchMenuOpen,
    () => setTouchMenuOpen(true),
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

  function startEdit() {
    if (!actions.edit || message.deleted) return;
    setEditDraft(message.conversationId, {
      messageId: message.id,
      text: message.body,
    });
  }

  useEffect(() => {
    if (!message.deleted) return;
    setMenuOpen(false);
    setTouchMenuOpen(false);
    setDeleteOpen(false);
    setForwardOpen(false);
    if (getEditDraft(message.conversationId)?.messageId === message.id) {
      clearEditDraft(message.conversationId);
    }
  }, [message.conversationId, message.deleted, message.id]);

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
      ? [{ key: "edit", label: "Edit", onSelect: startEdit }]
      : []),
    {
      key: "delete",
      label: isOutgoing ? "Delete" : "Delete for me",
      danger: true,
      onSelect: () => setDeleteOpen(true),
    },
  ];

  const visibleText = message.type === "system" ? "" : message.body;
  const touchItems: TouchMessageAction[] = [
    ...(actions.reply
      ? [
          {
            key: "reply",
            label: "Reply",
            icon: Reply,
            onSelect: () => {
              closeTouchMenu();
              startReply();
            },
          },
        ]
      : []),
    ...(actions.forward
      ? [
          {
            key: "forward",
            label: "Forward",
            icon: Forward,
            onSelect: () => {
              closeTouchMenu();
              setForwardOpen(true);
            },
          },
        ]
      : []),
    ...(canCopyVisibleText(message)
      ? [
          {
            key: "copy",
            label: "Copy",
            icon: Copy,
            onSelect: () => {
              void copyMessage(visibleText).then((copied) => {
                if (copied) closeTouchMenu();
              });
            },
          },
        ]
      : []),
    ...(actions.edit && !message.deleted
      ? [
          {
            key: "edit",
            label: "Edit",
            icon: Pencil,
            onSelect: () => {
              closeTouchMenu();
              startEdit();
            },
          },
        ]
      : []),
    ...(onEnterSelection
      ? [
          {
            key: "select",
            label: "Select",
            icon: ListChecks,
            onSelect: () => {
              const current = window.history.state;
              if (current?.chatMessageTouchMenu) {
                const next = { ...current };
                delete next.chatMessageTouchMenu;
                window.history.replaceState(next, "");
              }
              closeTouchMenu();
              onEnterSelection();
            },
          },
        ]
      : []),
    {
      key: "delete",
      label: "Delete",
      icon: Trash2,
      danger: true,
      dividerBefore: true,
      onSelect: () => {
        closeTouchMenu();
        setDeleteOpen(true);
      },
    },
  ];

  return {
    bubbleRef,
    menuOpen,
    setMenuOpen,
    touchMenuOpen,
    setTouchMenuOpen: closeTouchMenu,
    touchItems,
    editing,
    deleteOpen,
    setDeleteOpen,
    forwardOpen,
    setForwardOpen,
    imageOpen,
    setImageOpen,
    isOutgoing,
    pendingScope: deleteMutation.isPending
      ? (deleteMutation.variables ?? null)
      : null,
    canDeleteForEveryone: actions.deleteForEveryone,
    canReply: actions.reply,
    swipeOffset,
    swipeDragging,
    bubbleHandlers: {
      onPointerDown(event: PointerEvent<HTMLDivElement>) {
        longPress.onPointerDown(event);
      },
      onPointerMove(event: PointerEvent<HTMLDivElement>) {
        longPress.onPointerMove(event);
      },
      onPointerUp() {
        longPress.onPointerUp();
      },
      onPointerCancel() {
        longPress.onPointerCancel();
      },
      onTouchStart(event: TouchEvent<HTMLDivElement>) {
        swipeOrigin.current = null;
        if (selecting || !actions.reply || event.touches.length !== 1) return;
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
        const offset = swipeOffsetRef.current;
        const shouldReply =
          !selecting &&
          swipeOrigin.current?.locked === "x" &&
          offset >= swipeThreshold;
        swipeOrigin.current = null;
        if (offset > 8) suppressNextClick();
        setSwipeDragging(false);
        setOffset(0);
        if (shouldReply) startReply();
      },
      onTouchCancel() {
        swipeOrigin.current = null;
        setSwipeDragging(false);
        setOffset(0);
      },
      onContextMenu: longPress.onContextMenu,
    },
    items,
    startReply,
    removeMessage(scope: MessageDeleteScope) {
      if (deleteMutation.isPending) return;
      deleteMutation.mutate(scope, { onSuccess: () => setDeleteOpen(false) });
    },
  };
}
