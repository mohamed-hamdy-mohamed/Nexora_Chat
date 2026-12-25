import { Forward } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage, MessageReply } from "../../types";
import { replySnippetText } from "../../lib/reply-draft";
import { AudioMessagePlayer } from "../audio-message-player";

export type BubbleMessage = Exclude<ChatMessage, { type: "system" }>;

type MessageContentProps = {
  message: BubbleMessage;
  isOutgoing: boolean;
  replySenderName: string | null;
  onOpenImage: () => void;
  onOpenReply: (messageId: string) => void;
};

export function MessageContent({
  message,
  isOutgoing,
  replySenderName,
  onOpenImage,
  onOpenReply,
}: MessageContentProps) {
  if (message.deleted) {
    return <p className="text-sm italic">This message was deleted</p>;
  }

  return (
    <>
      {message.forwarded ? <ForwardedLabel /> : null}
      {message.replyTo ? (
        <ReplyQuote
          reply={message.replyTo}
          senderName={replySenderName ?? "Former member"}
          isOutgoing={isOutgoing}
          onOpen={() => onOpenReply(message.replyTo?.id ?? "")}
        />
      ) : null}
      <MessageBody
        message={message}
        isOutgoing={isOutgoing}
        onOpenImage={onOpenImage}
      />
    </>
  );
}

function ForwardedLabel() {
  return (
    <p className="mb-1 flex items-center gap-1 text-xs italic opacity-80">
      <Forward aria-hidden="true" className="size-3" />
      Forwarded
    </p>
  );
}

function ReplyQuote({
  reply,
  senderName,
  isOutgoing,
  onOpen,
}: {
  reply: MessageReply;
  senderName: string;
  isOutgoing: boolean;
  onOpen: () => void;
}) {
  const snippet = reply.deleted
    ? "This message was deleted"
    : replySnippetText(reply.type, reply.snippet);

  return (
    <button
      type="button"
      className={cn(
        "mb-1 flex w-full min-w-0 rounded-lg border-s-4 px-2 py-1 text-start",
        isOutgoing
          ? "border-white bg-white/15"
          : "border-accent bg-foreground/5",
      )}
      aria-label={
        reply.deleted
          ? `Reply from ${senderName}, this message was deleted`
          : `Reply from ${senderName}: ${snippet}`
      }
      onClick={onOpen}
    >
      <span className="min-w-0">
        <span
          dir="auto"
          className={cn(
            "block truncate text-start text-xs font-semibold",
            isOutgoing ? "text-white" : "text-accent",
          )}
        >
          {senderName}
        </span>
        <span
          dir="auto"
          className={cn(
            "line-clamp-2 text-start text-xs break-words",
            reply.deleted && "italic",
            isOutgoing ? "text-white/75" : "text-muted-foreground",
          )}
        >
          {snippet}
        </span>
      </span>
    </button>
  );
}

function MessageBody({
  message,
  isOutgoing,
  onOpenImage,
}: {
  message: BubbleMessage;
  isOutgoing: boolean;
  onOpenImage: () => void;
}) {
  switch (message.type) {
    case "text":
      return (
        <p
          dir="auto"
          className="text-message text-start break-words whitespace-pre-wrap"
        >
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
            <p
              dir="auto"
              className="text-message mt-2 text-start break-words whitespace-pre-wrap"
            >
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
