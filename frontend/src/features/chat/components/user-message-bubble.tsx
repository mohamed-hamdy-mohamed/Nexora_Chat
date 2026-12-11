import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api-error";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Button, Spinner, Textarea } from "@/shared/components";
import { deleteMessage, editMessage } from "../api";
import { useMessageLongPress } from "../hooks/use-message-long-press";
import { invalidateConversations } from "../lib/conversation-cache";
import {
  removeMessageFromCache,
  updateMessageInCache,
} from "../lib/message-cache";
import { formatMessageTime } from "../lib/message-time";
import type { ChatMessage } from "../types";
import { MessageActionsMenu } from "./message-actions-menu";
import {
  MessageBubbleContent,
  type BubbleMessage,
} from "./message-bubble-content";
import {
  cachedMessage,
  deletedMessageItem,
  withinWindow,
} from "./message-bubble.utils";
import {
  MessageDeleteDialog,
  type MessageDeleteScope,
} from "./message-delete-dialog";
import { MessageImagePreview } from "./message-image-preview";
import { SeenReceipts, type SeenReceipt } from "./seen-receipts";

const messageEditWindowMs = 15 * 60 * 1000;
const deleteForEveryoneWindowMs = 2 * 24 * 60 * 60 * 1000;

export type MessageBubbleProps = {
  message: ChatMessage;
  senderLabel: string;
  senderAvatarUrl?: string | null;
  seenBy?: readonly SeenReceipt[];
  isGroup?: boolean;
};

export function UserMessageBubble({
  message,
  senderLabel,
  senderAvatarUrl = null,
  seenBy = [],
  isGroup = false,
}: Omit<MessageBubbleProps, "message"> & { message: BubbleMessage }) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const editRef = useRef<HTMLTextAreaElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.body);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pendingScope, setPendingScope] = useState<MessageDeleteScope | null>(
    null,
  );
  const isOutgoing = message.direction === "outgoing";
  const isAudio = message.type === "audio";
  const isImage = message.type === "image";
  const time = formatMessageTime(message.sentAt);
  const trimmedDraft = draft.trim();
  const canCopy = message.type === "text";
  const canEdit =
    isOutgoing &&
    (message.type === "text" || message.type === "image") &&
    withinWindow(message.sentAt, messageEditWindowMs);
  const canDeleteForEveryone =
    isOutgoing && withinWindow(message.sentAt, deleteForEveryoneWindowMs);
  const canSave =
    !isSaving &&
    trimmedDraft.length >= 1 &&
    trimmedDraft.length <= 2000 &&
    trimmedDraft !== message.body;
  const longPress = useMessageLongPress(!message.deleted && !editing, () => {
    setMenuOpen(true);
  });

  useEffect(() => {
    if (!message.deleted) return;
    setMenuOpen(false);
    setEditing(false);
    setDeleteOpen(false);
  }, [message.deleted]);

  useEffect(() => {
    if (!editing) return;
    const node = editRef.current;
    if (!node) return;
    node.focus();
    const end = node.value.length;
    node.setSelectionRange(end, end);
  }, [editing]);

  function startEdit() {
    setDraft(message.body);
    setEditing(true);
  }

  function cancelEdit() {
    if (isSaving) return;
    setDraft(message.body);
    setEditing(false);
  }

  async function saveEdit() {
    if (isSaving) return;
    const text = draft.trim();
    if (text === message.body) {
      setEditing(false);
      return;
    }
    if (text.length < 1 || text.length > 2000) return;
    const userId = me?.id;
    if (!userId) return;

    setIsSaving(true);
    try {
      const updated = await editMessage(
        message.conversationId,
        message.id,
        text,
      );
      if (updated) {
        updateMessageInCache(
          queryClient,
          userId,
          message.conversationId,
          updated,
        );
        invalidateConversations(queryClient, userId);
      }
      setEditing(false);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleEditKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelEdit();
      return;
    }
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void saveEdit();
    }
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(message.body);
    } catch {
      toast.error("Couldn't copy that message.");
    }
  }

  async function removeMessage(scope: MessageDeleteScope) {
    if (pendingScope) return;
    const userId = me?.id;
    if (!userId) return;

    setPendingScope(scope);
    try {
      await deleteMessage(message.conversationId, message.id, scope);
      setDeleteOpen(false);
      if (scope === "me") {
        removeMessageFromCache(
          queryClient,
          userId,
          message.conversationId,
          message.id,
        );
      } else {
        const existing = cachedMessage(
          queryClient,
          userId,
          message.conversationId,
          message.id,
        );
        if (existing) {
          updateMessageInCache(
            queryClient,
            userId,
            message.conversationId,
            deletedMessageItem(existing),
          );
        }
      }
      invalidateConversations(queryClient, userId);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setPendingScope(null);
    }
  }

  const timeClassName = cn(
    "mt-1.5 flex items-center justify-end gap-1.5 text-[0.6875rem] leading-none tabular-nums",
    message.deleted
      ? "text-muted-foreground"
      : isOutgoing
        ? "text-white/75"
        : "text-foreground/60",
  );

  return (
    <li
      className={cn(
        "flex items-end gap-2",
        isOutgoing ? "justify-end" : "justify-start",
      )}
    >
      {!isOutgoing ? (
        <Avatar
          aria-hidden="true"
          alt={senderLabel}
          avatarUrl={senderAvatarUrl}
          fallback={initials(senderLabel) || "?"}
          size="sm"
          className="mb-0.5 size-7 border-white/30 bg-secondary text-[0.625rem]"
        />
      ) : null}
      <div
        className={cn(
          "group relative flex flex-col",
          isAudio || isImage
            ? "w-[min(88%,20rem)] max-w-[88%] sm:max-w-[min(60%,38rem)]"
            : "max-w-[min(60%,38rem)]",
          isOutgoing ? "items-end" : isAudio || isImage ? "items-start" : "",
          editing && "w-[min(88%,22rem)]",
        )}
      >
        <div
          ref={bubbleRef}
          style={{ WebkitTouchCallout: "none" }}
          className={cn(
            "flex flex-col rounded-[var(--radius-bubble)] shadow-sm",
            message.deleted
              ? "bg-muted px-4 py-2 text-muted-foreground"
              : isImage
                ? "px-2 pt-2 pb-2"
                : "px-4 py-2",
            message.deleted
              ? isOutgoing
                ? "rounded-br-md"
                : "rounded-bl-md"
              : isOutgoing
                ? "rounded-br-md bg-message-outgoing text-message-outgoing-foreground"
                : "rounded-bl-md bg-message-incoming text-message-incoming-foreground",
          )}
          {...(message.deleted || editing ? {} : longPress)}
        >
          {editing ? (
            <>
              {message.type === "image" && message.image ? (
                <img
                  src={message.image.url}
                  alt={message.body || "Image message"}
                  width={message.image.width}
                  height={message.image.height}
                  className="mb-2 max-h-80 max-w-full rounded-lg object-contain"
                />
              ) : null}
              <Textarea
                ref={editRef}
                value={draft}
                maxLength={2000}
                rows={3}
                disabled={isSaving}
                aria-label="Edit message"
                onChange={(event) => setDraft(event.currentTarget.value)}
                onKeyDown={handleEditKeyDown}
                className="min-h-16 w-full resize-none bg-surface text-sm text-foreground"
              />
              <div className="mt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isSaving}
                  onClick={cancelEdit}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canSave}
                  aria-busy={isSaving}
                  onClick={() => {
                    void saveEdit();
                  }}
                >
                  {isSaving ? <Spinner size="sm" label="" /> : null}
                  Save
                </Button>
              </div>
            </>
          ) : message.deleted ? (
            <p className="text-sm italic">This message was deleted</p>
          ) : (
            <MessageBubbleContent
              message={message}
              isOutgoing={isOutgoing}
              onOpenImage={() => setIsImagePreviewOpen(true)}
            />
          )}
          {!editing ? (
            <time dateTime={message.sentAt} className={timeClassName}>
              <span className="sr-only">{senderLabel}, </span>
              {!message.deleted && message.editedAt ? (
                <span>edited</span>
              ) : null}
              {time}
            </time>
          ) : null}
        </div>
        {!message.deleted && !editing ? (
          <MessageActionsMenu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            anchor={bubbleRef}
            isOutgoing={isOutgoing}
            canCopy={canCopy}
            canEdit={canEdit}
            onCopy={() => {
              void copyText();
            }}
            onEdit={startEdit}
            onDelete={() => setDeleteOpen(true)}
          />
        ) : null}
        {isGroup && seenBy.length > 0 ? (
          <div
            className={cn(
              "mt-1 flex",
              isOutgoing ? "justify-end" : "justify-start",
            )}
          >
            <SeenReceipts
              seenBy={seenBy}
              placement="below"
              align={isOutgoing ? "end" : "start"}
            />
          </div>
        ) : null}
        {message.type === "image" && message.image && !message.deleted ? (
          <MessageImagePreview
            open={isImagePreviewOpen}
            onOpenChange={setIsImagePreviewOpen}
            src={message.image.url}
            alt={message.body || "Image message"}
          />
        ) : null}
        {!isGroup && seenBy.length > 0 ? (
          <span
            className="mt-1 flex items-center justify-end gap-1"
            aria-label={`Seen by ${seenBy.map((reader) => reader.username).join(", ")}. Read times are not provided.`}
          >
            {seenBy.map((reader) => (
              <Avatar
                key={reader.id}
                title={`Seen by ${reader.username}. Read time is not available.`}
                aria-label={`Seen by ${reader.username}; read time is not available`}
                alt={reader.username}
                avatarUrl={reader.avatarUrl}
                fallback={initials(reader.username) || "?"}
                size="sm"
                className="size-5 border-white/30 bg-secondary text-[0.5rem]"
              />
            ))}
          </span>
        ) : null}
      </div>
      <MessageDeleteDialog
        open={deleteOpen}
        pendingScope={pendingScope}
        canDeleteForEveryone={canDeleteForEveryone}
        onOpenChange={setDeleteOpen}
        onDelete={(scope) => {
          void removeMessage(scope);
        }}
      />
    </li>
  );
}
