import { Reply } from "lucide-react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar } from "@/shared/components";
import type { ChatMessage } from "../../types";
import { SeenReceipts, type SeenReceipt } from "./seen-receipts";
import { DeleteMessageDialog } from "./delete-message-dialog";
import { ForwardDialog } from "./forward-dialog";
import { useMessageBubbleState } from "./hooks/use-message-bubble-state";
import { ImageLightbox } from "./image-lightbox";
import { messageColumnClass, messageShellClass } from "./lib/message-classes";
import { MessageActionsMenu } from "./message-actions-menu";
import { MessageContent } from "./message-content";
import { MessageEditor } from "./message-editor";
import { MessageMeta } from "./message-meta";
import { SystemMessage } from "./system-message";

type MessageBubbleProps = {
  message: ChatMessage;
  senderLabel: string;
  senderAvatarUrl?: string | null;
  seenBy?: readonly SeenReceipt[];
  isGroup?: boolean;
  readOnly?: boolean;
  replySenderName?: string | null;
  onJumpToMessage?: (messageId: string) => void;
};

export function MessageBubble({
  message,
  senderLabel,
  senderAvatarUrl = null,
  seenBy = [],
  isGroup = false,
  readOnly = false,
  replySenderName = null,
  onJumpToMessage,
}: MessageBubbleProps) {
  const state = useMessageBubbleState(message, { readOnly, senderLabel });
  if (message.type === "system") {
    return <SystemMessage body={message.body} messageId={message.id} />;
  }

  const isAudio = message.type === "audio";
  const isImage = message.type === "image";
  const isMedia = isAudio || isImage;
  const interactive = !message.deleted && !state.editing;

  return (
    <li
      className={cn(
        "flex items-end gap-2",
        state.isOutgoing ? "justify-end" : "justify-start",
      )}
    >
      {!state.isOutgoing ? (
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
        className={messageColumnClass(state.isOutgoing, isMedia, state.editing)}
      >
        {state.swipeOffset > 0 ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1 z-[1] -translate-y-1/2 text-accent"
            style={{ opacity: Math.min(1, state.swipeOffset / 48) }}
          >
            <Reply className="size-5" />
          </span>
        ) : null}
        <div
          ref={state.bubbleRef}
          data-message-id={message.id}
          style={{
            WebkitTouchCallout: "none",
            transform: state.swipeOffset
              ? `translate3d(${state.swipeOffset}px, 0, 0)`
              : undefined,
            transition: state.swipeDragging ? "none" : "transform 150ms ease",
          }}
          className={messageShellClass(
            message.deleted,
            state.isOutgoing,
            isImage,
          )}
          {...(interactive ? state.bubbleHandlers : {})}
        >
          {state.editing ? (
            <MessageEditor
              initialText={message.body}
              image={isImage ? message.image : null}
              isSaving={state.isSaving}
              onSave={state.saveEdit}
              onCancel={state.cancelEdit}
            />
          ) : (
            <MessageContent
              message={message}
              isOutgoing={state.isOutgoing}
              replySenderName={replySenderName}
              onOpenImage={() => state.setImageOpen(true)}
              onOpenReply={(messageId) => {
                if (messageId) onJumpToMessage?.(messageId);
              }}
            />
          )}
          {!state.editing ? (
            <MessageMeta
              sentAt={message.sentAt}
              senderLabel={senderLabel}
              editedAt={message.editedAt}
              deleted={message.deleted}
              isOutgoing={state.isOutgoing}
            />
          ) : null}
        </div>
        {interactive && state.canReply ? (
          <button
            type="button"
            aria-label="Reply"
            title="Reply"
            className={cn(
              "absolute top-1/2 z-[1] hidden size-7 -translate-y-1/2 items-center justify-center rounded-full text-foreground/70 hover:bg-foreground/10 hover:text-foreground",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "pointer-fine:inline-flex pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100",
              state.isOutgoing ? "right-full mr-1" : "left-full ml-1",
            )}
            onClick={state.startReply}
          >
            <Reply aria-hidden="true" className="size-4" />
          </button>
        ) : null}
        {interactive ? (
          <MessageActionsMenu
            open={state.menuOpen}
            onOpenChange={state.setMenuOpen}
            anchor={state.bubbleRef}
            isOutgoing={state.isOutgoing}
            items={state.items}
          />
        ) : null}
        {seenBy.length > 0 && isGroup ? (
          <div
            className={cn(
              "mt-1 flex",
              state.isOutgoing ? "justify-end" : "justify-start",
            )}
          >
            <SeenReceipts
              seenBy={seenBy}
              placement="below"
              align={state.isOutgoing ? "end" : "start"}
            />
          </div>
        ) : null}
        {isImage && message.image && !message.deleted ? (
          <ImageLightbox
            open={state.imageOpen}
            onOpenChange={state.setImageOpen}
            image={message.image}
            alt={message.body || "Image message"}
          />
        ) : null}
        {seenBy.length > 0 && !isGroup ? (
          <SeenReceipts seenBy={seenBy} placement="inline" />
        ) : null}
      </div>
      <DeleteMessageDialog
        open={state.deleteOpen}
        onOpenChange={state.setDeleteOpen}
        canDeleteForEveryone={state.canDeleteForEveryone}
        pendingScope={state.pendingScope}
        onDelete={state.removeMessage}
      />
      {state.forwardOpen ? (
        <ForwardDialog
          open
          onOpenChange={state.setForwardOpen}
          message={message}
        />
      ) : null}
    </li>
  );
}
