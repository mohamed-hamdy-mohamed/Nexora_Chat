import { Check, Reply } from "lucide-react";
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
import { MessageMeta } from "./message-meta";
import { SystemMessage } from "./system-message";
import { TouchMessageMenu } from "./touch-message-menu";

const touchMessageClass =
  "pointer-coarse:select-none pointer-coarse:[-webkit-user-select:none] pointer-coarse:[-webkit-touch-callout:none] pointer-coarse:[-webkit-tap-highlight-color:transparent] pointer-coarse:[touch-action:manipulation]";

type MessageBubbleProps = {
  message: ChatMessage;
  senderLabel: string;
  senderAvatarUrl?: string | null;
  seenBy?: readonly SeenReceipt[];
  isGroup?: boolean;
  readOnly?: boolean;
  replySenderName?: string | null;
  onJumpToMessage?: (messageId: string) => void;
  selecting?: boolean;
  selected?: boolean;
  onEnterSelection?: () => void;
  onToggleSelection?: () => void;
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
  selecting = false,
  selected = false,
  onEnterSelection,
  onToggleSelection,
}: MessageBubbleProps) {
  const state = useMessageBubbleState(message, {
    readOnly,
    senderLabel,
    selecting,
    onEnterSelection,
  });
  if (message.type === "system") {
    return <SystemMessage body={message.body} messageId={message.id} />;
  }

  const isAudio = message.type === "audio";
  const isImage = message.type === "image";
  const isMedia = isAudio || isImage;
  const interactive = !message.deleted;
  const canSelect = interactive;

  return (
    <li
      className={cn(
        "flex items-end gap-2",
        touchMessageClass,
        state.isOutgoing ? "justify-end" : "justify-start",
        selecting && canSelect && "cursor-pointer rounded-lg px-1 py-0.5",
        selecting && selected && "bg-white/10",
      )}
      aria-selected={selecting && canSelect ? selected : undefined}
      onClickCapture={(event) => {
        if (!selecting || !canSelect) return;
        event.preventDefault();
        event.stopPropagation();
        onToggleSelection?.();
      }}
      onContextMenu={(event) => {
        if (!window.matchMedia("(pointer: coarse)").matches) return;
        event.preventDefault();
      }}
    >
      {selecting && canSelect ? (
        <span
          aria-hidden="true"
          className={cn(
            "mb-1.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
            selected
              ? "border-primary bg-primary text-primary-foreground"
              : "border-white/50 bg-transparent",
          )}
        >
          {selected ? <Check className="size-3" /> : null}
        </span>
      ) : null}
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
      <div className={messageColumnClass(state.isOutgoing, isMedia, false)}>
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
          className={cn(
            messageShellClass(message.deleted, state.isOutgoing, isImage),
            touchMessageClass,
          )}
          {...(interactive ? state.bubbleHandlers : {})}
        >
          <MessageContent
            message={message}
            isOutgoing={state.isOutgoing}
            replySenderName={replySenderName}
            onOpenImage={() => state.setImageOpen(true)}
            onOpenReply={(messageId) => {
              if (messageId) onJumpToMessage?.(messageId);
            }}
          />
          <MessageMeta
            sentAt={message.sentAt}
            senderLabel={senderLabel}
            editedAt={message.editedAt}
            deleted={message.deleted}
            isOutgoing={state.isOutgoing}
          />
        </div>
        {interactive && state.canReply && !selecting ? (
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
        {interactive && !selecting ? (
          <>
            <MessageActionsMenu
              open={state.menuOpen}
              onOpenChange={state.setMenuOpen}
              anchor={state.bubbleRef}
              isOutgoing={state.isOutgoing}
              items={state.items}
            />
            <TouchMessageMenu
              open={state.touchMenuOpen}
              onOpenChange={state.setTouchMenuOpen}
              anchor={state.bubbleRef}
              isOutgoing={state.isOutgoing}
              items={state.touchItems}
            />
          </>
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
