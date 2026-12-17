import { initials } from "@/lib/initials";
import { Avatar, Button, Spinner } from "@/shared/components";
import type { ChatMessage, ConversationListItem } from "../../types";
import { groupMessagesByDay } from "../../lib/message-time";
import { GroupAvatar } from "../group";
import { MessageBubble } from "../message-bubble";
import { MessageDateSeparator } from "./message-date-separator";
import { useGroupTypingLabel, useIsTyping } from "../../hooks";
import { TypingDots } from "./typing-dots";
import { conversationTitle, messageSenderLabel } from "../../lib/conversations";
import { useJumpToMessage } from "./hooks/use-jump-to-message";
import {
  useMessageScroll,
  type LoadOlderMessages,
} from "./hooks/use-message-scroll";
import { useReadReceipts } from "./hooks/use-read-receipts";
import { messageAvatarUrl, replySenderName } from "./lib/message-helpers";

type MessageListProps = {
  conversation: ConversationListItem;
  messages: readonly ChatMessage[];
  isPending?: boolean;
  errorMessage?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: LoadOlderMessages;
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
  const isGroup = conversation.type === "group";
  const { currentUserId, seenByMessageId } = useReadReceipts(
    conversation,
    messages,
  );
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
  const {
    scrollerRef,
    pauseStickUntilRef,
    pendingJumpRef,
    flashMessageRef,
    loadOlderMessages,
  } = useMessageScroll({
    conversationId: conversation.id,
    messages,
    anotherUserIsTyping,
    groupTypingLabel,
    onLoadMore,
  });
  const { jumpToMessage } = useJumpToMessage({
    conversationId: conversation.id,
    hasMore,
    onLoadMore,
    scrollerRef,
    pendingJumpRef,
    pauseStickUntilRef,
    flashMessageRef,
  });

  const groups = groupMessagesByDay([...messages]);
  const title = conversationTitle(conversation);
  const readOnly =
    conversation.membershipStatus === "left" ||
    conversation.membershipStatus === "removed";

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
              onClick={() => {
                void loadOlderMessages();
              }}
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
                      readOnly={readOnly}
                      replySenderName={replySenderName(
                        conversation,
                        message.replyTo,
                        currentUserId,
                      )}
                      onJumpToMessage={(messageId) => {
                        void jumpToMessage(messageId);
                      }}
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
