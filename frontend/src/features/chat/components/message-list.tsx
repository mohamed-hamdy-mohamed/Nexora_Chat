import { useEffect, useRef } from "react";
import { useMe } from "@/features/auth";
import { initials } from "@/lib/initials";
import { Avatar, Button, Spinner } from "@/shared/components";
import type { ChatMessage, ConversationListItem } from "../types";
import { groupMessagesByDay } from "../lib/message-time";
import { GroupAvatar } from "./group";
import { MessageBubble, type SeenReceipt } from "./message-bubble";
import { MessageDateSeparator } from "./message-date-separator";
import { useGroupTypingLabel, useIsTyping } from "../hooks";
import { TypingDots } from "./typing-dots";
import { conversationTitle, messageSenderLabel } from "../lib/conversations";

type MessageListProps = {
  conversation: ConversationListItem;
  messages: readonly ChatMessage[];
  isPending?: boolean;
  errorMessage?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
};

export function MessageList({
  conversation,
  messages,
  isPending = false,
  errorMessage,
  isRetrying = false,
  onRetry,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
}: MessageListProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { data: me } = useMe();
  const groups = groupMessagesByDay([...messages]);
  const title = conversationTitle(conversation);
  const isGroup = conversation.type === "group";
  const peerIsTyping = useIsTyping(
    conversation.id,
    conversation.anotherUser?.id,
  );

  const groupTypingLabel = useGroupTypingLabel(
    conversation.id,
    isGroup ? conversation.members : undefined,
  );
  const anotherUserIsTyping = isGroup
    ? groupTypingLabel !== null
    : peerIsTyping;
  const seenByMessageId = readReceiptsByMessage(
    messages,
    isGroup
      ? (conversation.members ?? []).filter((member) => member.id !== me?.id)
      : conversation.anotherUser
        ? [conversation.anotherUser]
        : [],
  );

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) {
      return;
    }
    node.scrollTop = node.scrollHeight;
  }, [anotherUserIsTyping, conversation.id, groupTypingLabel, messages.length]);

  if (isPending) {
    return (
      <div
        role="status"
        className="chat-wallpaper flex min-h-0 flex-1 items-center justify-center"
      >
        <Spinner
          className="text-foreground dark:text-white"
          label="Loading messages"
        />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="chat-wallpaper flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center"
      >
        <p className="max-w-xs text-sm text-foreground/70 dark:text-white/70">
          {errorMessage}
        </p>
        {onRetry ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-4"
            disabled={isRetrying}
            onClick={onRetry}
          >
            {isRetrying ? <Spinner size="sm" label="" /> : null}
            Try again
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={scrollerRef}
      data-slot="message-list"
      role="region"
      tabIndex={0}
      aria-label={isGroup ? `Messages in ${title}` : `Messages with ${title}`}
      className="chat-wallpaper min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 focus-visible:outline-offset-[-2px] sm:px-6"
    >
      <div className="flex min-h-full w-full flex-col">
        {hasMore && onLoadMore ? (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-foreground/70 dark:text-white/70"
              disabled={isLoadingMore}
              onClick={onLoadMore}
            >
              {isLoadingMore ? (
                <Spinner size="sm" label="Loading more messages" />
              ) : (
                "Load earlier messages"
              )}
            </Button>
          </div>
        ) : null}
        {groups.length === 0 ? (
          <p className="flex flex-1 items-center justify-center px-6 text-center text-sm text-foreground/65 dark:text-white/65">
            {isGroup
              ? `No messages in the ${title} group yet.`
              : `No messages with ${title} yet.`}
          </p>
        ) : (
          <div className="flex flex-col gap-7">
            {groups.map((group) => (
              <section key={group.label} className="flex flex-col gap-4">
                <MessageDateSeparator label={group.label} />
                <ol className="flex flex-col gap-2.5">
                  {group.messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      senderLabel={messageSenderLabel(conversation, message)}
                      senderAvatarUrl={messageAvatarUrl(conversation, message)}
                      isGroup={isGroup}
                      seenBy={seenByMessageId.get(message.id)}
                    />
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
        {anotherUserIsTyping ? (
          <div
            role="status"
            aria-label={
              isGroup && groupTypingLabel
                ? groupTypingLabel
                : "Someone is typing"
            }
            className="mt-auto flex items-end gap-2 pt-2.5"
          >
            {isGroup ? (
              <GroupAvatar
                size="sm"
                className="mb-0.5 size-7 border-white/30 bg-secondary"
                avatarUrl={conversation.avatarUrl}
                alt={title}
              />
            ) : (
              <Avatar
                aria-hidden="true"
                alt={title}
                avatarUrl={conversation.anotherUser?.avatarUrl}
                fallback={initials(title) || "?"}
                size="sm"
                className="mb-0.5 size-7 border-white/30 bg-secondary text-[0.625rem]"
              />
            )}
            <div className="flex max-w-[min(60%,38rem)] flex-col rounded-[var(--radius-bubble)] rounded-bl-md bg-message-incoming px-4 py-2 text-message-incoming-foreground shadow-sm">
              {isGroup && groupTypingLabel ? (
                <span className="text-xs leading-4">{groupTypingLabel}</span>
              ) : null}
              <TypingDots className="py-1" />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

type ReadCursor = {
  id: string;
  username: string;
  avatarUrl?: string | null;
  lastReadMessageId?: string | null;
};

function messageAvatarUrl(
  conversation: ConversationListItem,
  message: ChatMessage,
) {
  if (message.type === "system" || message.direction === "outgoing")
    return null;
  if (conversation.type === "direct") {
    return conversation.anotherUser?.avatarUrl ?? null;
  }
  return (
    conversation.members?.find((member) => member.id === message.senderId)
      ?.avatarUrl ?? null
  );
}

/** Latest outgoing message covered by one reader's cursor. Same comparison as direct chats. */
function latestReadOutgoingId(
  messages: readonly ChatMessage[],
  lastReadMessageId: string | null | undefined,
) {
  if (!lastReadMessageId) return undefined;

  return messages.findLast(
    (message) =>
      message.type !== "system" &&
      message.direction === "outgoing" &&
      message.id <= lastReadMessageId,
  )?.id;
}

function readReceiptsByMessage(
  messages: readonly ChatMessage[],
  readers: readonly ReadCursor[],
) {
  const seenByMessageId = new Map<string, SeenReceipt[]>();

  for (const reader of readers) {
    const messageId = latestReadOutgoingId(messages, reader.lastReadMessageId);
    if (!messageId) continue;

    const receipts = seenByMessageId.get(messageId) ?? [];
    receipts.push({
      id: reader.id,
      username: reader.username,
      avatarUrl: reader.avatarUrl ?? null,
    });
    seenByMessageId.set(messageId, receipts);
  }

  return seenByMessageId;
}
