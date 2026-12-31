import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { initials } from "@/lib/initials";
import { Avatar, Button, Spinner } from "@/shared/components";
import type { ChatMessage, ConversationListItem } from "../../types";
import { groupMessagesByDay } from "../../lib/message-time";
import { setReplyDraft } from "../../lib/reply-draft";
import { GroupAvatar } from "../group";
import { MessageBubble } from "../message-bubble";
import { DeleteMessageDialog } from "../message-bubble/delete-message-dialog";
import { ForwardDialog } from "../message-bubble/forward-dialog";
import { useDeleteMessages } from "../message-bubble/hooks/use-message-mutations";
import {
  copyPlainText,
  getMessageActions,
} from "../message-bubble/lib/message-actions";
import type { BubbleMessage } from "../message-bubble/message-content";
import type { ChatSelectionBar } from "../chat-thread/chat-header";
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
  onSelectionChange?: (selection: ChatSelectionBar | null) => void;
};

function isSelectableMessage(message: ChatMessage): message is BubbleMessage {
  return message.type !== "system" && !message.deleted;
}

async function copyText(text: string) {
  try {
    await copyPlainText(text);
    toast.success("Copied");
  } catch {
    toast.error("Couldn't copy that message.");
  }
}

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
  onSelectionChange,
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

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const selecting = selectedIds.length > 0;
  const historyPushedRef = useRef(false);
  const deleteMessages = useDeleteMessages(conversation.id);
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;

  const selectedMessages = useMemo(
    () =>
      messages.filter(
        (message): message is BubbleMessage =>
          selectedIds.includes(message.id) && isSelectableMessage(message),
      ),
    [messages, selectedIds],
  );

  useEffect(() => {
    if (
      historyPushedRef.current &&
      window.history.state?.chatMessageSelection === conversation.id
    ) {
      historyPushedRef.current = false;
      window.history.back();
    } else {
      historyPushedRef.current = false;
    }
    setSelectedIds([]);
    setDeleteOpen(false);
    setForwardOpen(false);
  }, [conversation.id]);

  useEffect(() => {
    setSelectedIds((current) => {
      const next = current.filter((id) =>
        messages.some(
          (message) => message.id === id && isSelectableMessage(message),
        ),
      );
      return next.length === current.length ? current : next;
    });
  }, [messages]);

  useEffect(() => {
    if (!selecting) {
      if (
        historyPushedRef.current &&
        window.history.state?.chatMessageSelection
      ) {
        historyPushedRef.current = false;
        window.history.back();
      } else {
        historyPushedRef.current = false;
      }
      return;
    }

    if (!historyPushedRef.current) {
      window.history.pushState({ chatMessageSelection: conversation.id }, "");
      historyPushedRef.current = true;
    }

    function onPopState() {
      historyPushedRef.current = false;
      setSelectedIds([]);
      setDeleteOpen(false);
      setForwardOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedIds([]);
    }

    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [conversation.id, selecting]);

  useEffect(() => {
    return () => {
      onSelectionChangeRef.current?.(null);
    };
  }, []);

  function enterSelection(messageId: string) {
    setSelectedIds([messageId]);
  }

  function toggleSelection(messageId: string) {
    setSelectedIds((current) =>
      current.includes(messageId)
        ? current.filter((id) => id !== messageId)
        : [...current, messageId],
    );
  }

  const copyBody = selectedMessages
    .filter((message) => message.type === "text")
    .map((message) => message.body)
    .join("\n");
  const onlySelected =
    selectedMessages.length === 1 ? selectedMessages[0] : null;
  const onlyActions = onlySelected
    ? getMessageActions(onlySelected, {
        isOutgoing: onlySelected.direction === "outgoing",
        readOnly,
      })
    : null;
  const canDeleteForEveryone =
    selectedMessages.length > 0 &&
    selectedMessages.every(
      (message) =>
        getMessageActions(message, {
          isOutgoing: message.direction === "outgoing",
          readOnly,
        }).deleteForEveryone,
    );
  const forwardable = selectedMessages.filter(
    (message) =>
      getMessageActions(message, {
        isOutgoing: message.direction === "outgoing",
        readOnly,
      }).forward,
  );

  useEffect(() => {
    if (!selecting || selectedMessages.length === 0) {
      onSelectionChangeRef.current?.(null);
      return;
    }

    onSelectionChangeRef.current?.({
      count: selectedMessages.length,
      showReply: Boolean(onlyActions?.reply),
      showCopy: copyBody.length > 0,
      showForward: forwardable.length > 0,
      showDelete: true,
      onClose: () => setSelectedIds([]),
      onReply: () => {
        if (!onlySelected || !onlyActions?.reply) return;
        setReplyDraft(conversation.id, {
          messageId: onlySelected.id,
          senderName: messageSenderLabel(conversation, onlySelected),
          type: onlySelected.type,
          snippet:
            onlySelected.type === "audio"
              ? ""
              : onlySelected.body.slice(0, 100),
          imageUrl:
            onlySelected.type === "image"
              ? (onlySelected.image?.url ?? null)
              : null,
        });
        setSelectedIds([]);
      },
      onCopy: () => {
        if (!copyBody) return;
        void copyText(copyBody);
      },
      onForward: () => {
        if (forwardable.length === 0) return;
        setForwardOpen(true);
      },
      onDelete: () => setDeleteOpen(true),
    });
  }, [
    conversation,
    copyBody,
    forwardable.length,
    onlyActions?.reply,
    onlySelected?.id,
    selectedMessages.length,
    selecting,
  ]);

  const selectionDialogs = (
    <>
      <DeleteMessageDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        canDeleteForEveryone={canDeleteForEveryone}
        pendingScope={
          deleteMessages.isPending
            ? (deleteMessages.variables?.scope ?? null)
            : null
        }
        onDelete={(scope) => {
          if (deleteMessages.isPending || selectedMessages.length === 0) {
            return;
          }
          deleteMessages.mutate(
            {
              messageIds: selectedMessages.map((message) => message.id),
              scope,
            },
            {
              onSuccess: () => {
                setDeleteOpen(false);
                setSelectedIds([]);
              },
            },
          );
        }}
      />
      {forwardOpen && forwardable[0] ? (
        <ForwardDialog
          open
          onOpenChange={setForwardOpen}
          message={forwardable[0]}
          messages={forwardable}
        />
      ) : null}
    </>
  );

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
    <>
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
                        senderAvatarUrl={messageAvatarUrl(
                          conversation,
                          message,
                        )}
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
                        selecting={selecting}
                        selected={selectedIds.includes(message.id)}
                        onEnterSelection={() => enterSelection(message.id)}
                        onToggleSelection={() => toggleSelection(message.id)}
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
      {selectionDialogs}
    </>
  );
}
