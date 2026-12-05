import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/initials";
import { Avatar } from "@/shared/components";
import { X } from "lucide-react";
import type { ChatMessage } from "../types";
import { formatMessageTime } from "../lib/message-time";
import { AudioMessagePlayer } from "./audio-message-player";
import { SeenReceipts, type SeenReceipt } from "./seen-receipts";

export type { SeenReceipt };

type MessageBubbleProps = {
  message: ChatMessage;
  senderLabel: string;
  senderAvatarUrl?: string | null;
  seenBy?: readonly SeenReceipt[];
  isGroup?: boolean;
};

type BubbleMessage = Exclude<ChatMessage, { type: "system" }>;

function renderBubbleContent(
  message: BubbleMessage,
  isOutgoing: boolean,
  onOpenImage: () => void,
) {
  switch (message.type) {
    case "text":
      return (
        <p className="text-message break-words whitespace-pre-wrap">
          {message.body}
        </p>
      );
    case "audio":
      return message.audio ? (
        <AudioMessagePlayer
          src={message.audio.url}
          durationSec={message.audio.durationSec}
          tone={isOutgoing ? "outgoing" : "incoming"}
        />
      ) : (
        <p className="text-message">Voice message unavailable</p>
      );
    case "image":
      return message.image ? (
        <>
          <button
            type="button"
            className="block max-w-full overflow-hidden rounded-lg"
            aria-label="Open image preview"
            onClick={onOpenImage}
          >
            <img
              src={message.image.url}
              alt={message.body || "Image message"}
              width={message.image.width}
              height={message.image.height}
              className="max-h-80 max-w-full object-contain"
            />
          </button>
          {message.body ? (
            <p className="text-message mt-2 break-words whitespace-pre-wrap">
              {message.body}
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-message">Image unavailable</p>
      );
  }

  const exhaustiveCheck: never = message;
  return exhaustiveCheck;
}

export function MessageBubble({
  message,
  senderLabel,
  senderAvatarUrl = null,
  seenBy = [],
  isGroup = false,
}: MessageBubbleProps) {
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  if (message.type === "system") {
    return (
      <li className="flex justify-center">
        <p
          dir="auto"
          className="max-w-[80%] rounded-full bg-muted px-3 py-1 text-center text-xs leading-5 break-words whitespace-pre-wrap text-muted-foreground"
        >
          {message.body}
        </p>
      </li>
    );
  }

  const isOutgoing = message.direction === "outgoing";
  const isAudio = message.type === "audio";
  const isImage = message.type === "image";
  const time = formatMessageTime(message.sentAt);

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
          "flex flex-col",
          isAudio || isImage
            ? "w-[min(88%,20rem)] max-w-[88%] sm:max-w-[min(60%,38rem)]"
            : "max-w-[min(60%,38rem)]",
          isOutgoing ? "items-end" : isAudio || isImage ? "items-start" : "",
        )}
      >
        <div
          className={cn(
            "flex flex-col rounded-[var(--radius-bubble)] shadow-sm",
            isImage ? "px-2 pt-2 pb-2" : "px-4 py-2",
            isOutgoing
              ? "rounded-br-md bg-message-outgoing text-message-outgoing-foreground"
              : "rounded-bl-md bg-message-incoming text-message-incoming-foreground",
          )}
        >
          {renderBubbleContent(message, isOutgoing, () =>
            setIsImagePreviewOpen(true),
          )}
          <time
            dateTime={message.sentAt}
            className={cn(
              "mt-1.5 block text-right text-[0.6875rem] leading-none tabular-nums",
              isOutgoing ? "text-white/75" : "text-foreground/60",
            )}
          >
            <span className="sr-only">{senderLabel}, </span>
            {time}
          </time>
        </div>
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
        {message.type === "image" && message.image ? (
          <Dialog.Root
            open={isImagePreviewOpen}
            onOpenChange={setIsImagePreviewOpen}
          >
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-black/95" />
              <Dialog.Popup className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 outline-none">
                <Dialog.Title className="sr-only">Image preview</Dialog.Title>
                <Dialog.Close
                  aria-label="Close image preview"
                  className="absolute top-4 right-4 inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <X aria-hidden="true" />
                </Dialog.Close>
                <img
                  src={message.image.url}
                  alt={message.body || "Image message"}
                  className="max-h-full max-w-full object-contain"
                />
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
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
    </li>
  );
}
