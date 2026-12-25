import { useEffect, useRef, type MouseEvent, type TouchEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { NavLink } from "react-router";
import { useMe } from "@/features/auth";
import { queryKeys } from "@/lib/query-keys";
import { initials } from "@/lib/initials";
import { Avatar } from "@/shared/components";
import { cn } from "@/lib/utils";
import { conversationTitle } from "../../lib/conversations";
import { formatConversationTimestamp } from "../../lib/message-time";
import { chatPaths } from "../../paths";
import type { ConversationListItem as Conversation } from "../../types";
import { useGroupTypingLabel, useIsTyping } from "../../hooks";
import { ConversationContextMenu } from "../conversation-actions";
import { GroupAvatar } from "../group";

const longPressMs = 500;

type ConversationListItemProps = {
  conversation: Conversation;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (conversationId: string) => void;
  onEnterSelection?: (conversationId: string) => void;
};

function useTouchLongPress(enabled: boolean, onLongPress: () => void) {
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
    onTouchStart(event: TouchEvent<HTMLLIElement>) {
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
    onTouchMove(event: TouchEvent<HTMLLIElement>) {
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
    onContextMenu(event: MouseEvent<HTMLLIElement>) {
      if (!enabledRef.current) return;
      if (!window.matchMedia("(pointer: coarse)").matches) return;
      event.preventDefault();
      clearTimer();
      suppressNextClick();
      onLongPressRef.current();
    },
  };
}

export function ConversationListItem({
  conversation,
  selectionMode = false,
  selected = false,
  onToggleSelect,
  onEnterSelection,
}: ConversationListItemProps) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const title = conversationTitle(conversation);
  const unreadCount = conversation.unreadCount;
  const isGroup = conversation.type === "group";
  const peerIsTyping = useIsTyping(
    conversation.id,
    conversation.anotherUser?.id,
  );
  const groupTypingLabel = useGroupTypingLabel(
    conversation.id,
    isGroup ? conversation.members : undefined,
  );
  const isTyping = isGroup ? groupTypingLabel !== null : peerIsTyping;
  const timestamp = conversation.lastMessageAt
    ? formatConversationTimestamp(conversation.lastMessageAt)
    : null;
  const longPress = useTouchLongPress(!selectionMode, () => {
    onEnterSelection?.(conversation.id);
  });

  const rowClassName = (isActive: boolean) =>
    cn(
      "group flex min-h-[4.25rem] w-full items-center gap-3 rounded-xl px-3 py-2 text-left select-none motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)]",
      isActive
        ? "bg-[var(--conversation-active)] text-primary-foreground"
        : "hover:bg-secondary/65",
      selectionMode && selected && !isActive ? "bg-secondary/80" : null,
    );

  const rowContent = (
    <>
      {selectionMode ? (
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-primary pointer-events-none"
          checked={selected}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
        />
      ) : null}
      <span className="relative inline-flex shrink-0">
        {isGroup ? (
          <GroupAvatar
            size="lg"
            avatarUrl={conversation.avatarUrl}
            alt={title}
          />
        ) : (
          <Avatar
            aria-hidden="true"
            alt={title}
            avatarUrl={conversation.anotherUser?.avatarUrl}
            fallback={initials(title) || "?"}
            size="lg"
          />
        )}
        {conversation.anotherUser ? (
          <span
            role="img"
            aria-label={`${title} is ${conversation.anotherUser.isOnline ? "online" : "offline"}`}
            className={cn(
              "absolute bottom-0 right-0 size-3 rounded-full border-2 border-background",
              conversation.anotherUser.isOnline
                ? "bg-status-online"
                : "bg-status-offline",
            )}
          />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-1 items-start justify-between gap-2">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">
            {isGroup ? <span className="sr-only">Group, </span> : null}
            {title}
          </span>
          {isTyping ? (
            <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground group-aria-[current=page]:text-primary-foreground/70">
              <span className="truncate">
                {isGroup ? groupTypingLabel : "typing..."}
              </span>
            </span>
          ) : conversation.lastMessagePreview ? (
            <span className="mt-1 truncate text-xs text-muted-foreground group-aria-[current=page]:text-primary-foreground/70">
              {conversation.lastMessagePreview}
            </span>
          ) : (
            <span aria-hidden="true" className="mt-1 h-4" />
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          {timestamp && conversation.lastMessageAt ? (
            <time
              dateTime={conversation.lastMessageAt}
              className="text-[0.6875rem] text-muted-foreground tabular-nums group-aria-[current=page]:text-primary-foreground/75"
            >
              {timestamp}
            </time>
          ) : (
            <span aria-hidden="true" className="h-4" />
          )}
          {unreadCount > 0 ? (
            <span
              aria-label={`${unreadCount} unread message${unreadCount === 1 ? "" : "s"}`}
              title={`${unreadCount} unread message${unreadCount === 1 ? "" : "s"}`}
              className="inline-flex min-h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold leading-none text-primary-foreground group-aria-[current=page]:bg-primary-foreground/15 group-aria-[current=page]:text-primary-foreground"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </span>
      </span>
    </>
  );

  const row = selectionMode ? (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${selected ? "Deselect" : "Select"} ${title}`}
      onClick={() => {
        onToggleSelect?.(conversation.id);
      }}
      className={rowClassName(false)}
    >
      {rowContent}
    </button>
  ) : (
    <NavLink
      to={chatPaths.conversation(conversation.id)}
      onClick={() => {
        const userId = me?.id;
        if (!userId) return;

        let shouldLoadMembers = false;
        queryClient.setQueryData<Conversation>(
          queryKeys.conversation(userId, conversation.id),
          (current) => {
            const members = conversation.members ?? current?.members;
            shouldLoadMembers =
              conversation.type === "group" && members == null;
            return { ...conversation, members };
          },
        );
        if (shouldLoadMembers) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.conversation(userId, conversation.id),
          });
        }
      }}
      className={({ isActive }) => rowClassName(isActive)}
    >
      {rowContent}
    </NavLink>
  );

  return (
    <li className="select-none" {...longPress}>
      {selectionMode ? (
        row
      ) : (
        <ConversationContextMenu conversation={conversation} title={title}>
          {row}
        </ConversationContextMenu>
      )}
    </li>
  );
}
