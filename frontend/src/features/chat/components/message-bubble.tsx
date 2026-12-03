import { cn } from "@/lib/utils";
import { initials } from "@/lib/initials";
import { Avatar } from "@/shared/components";
import type { ChatMessage } from "../types";
import { formatMessageTime } from "../lib/message-time";
import { AudioMessagePlayer } from "./audio-message-player";
import { SeenReceipts, type SeenReceipt } from "./seen-receipts";

export type { SeenReceipt };

type MessageBubbleProps = {
  message: ChatMessage;
  senderLabel: string;
  seenBy?: readonly SeenReceipt[];
  isGroup?: boolean;
};

type BubbleMessage = Exclude<ChatMessage, { type: "system" }>;

function renderBubbleContent(message: BubbleMessage, isOutgoing: boolean) {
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
  }

  const exhaustiveCheck: never = message;
  return exhaustiveCheck;
}

export function MessageBubble({
  message,
  senderLabel,
  seenBy = [],
  isGroup = false,
}: MessageBubbleProps) {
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
          alt=""
          fallback={initials(senderLabel) || "?"}
          size="sm"
          className="mb-0.5 size-7 border-white/30 bg-secondary text-[0.625rem]"
        />
      ) : null}
      <div
        className={cn(
          "flex flex-col",
          isAudio
            ? "w-[min(88%,20rem)] max-w-[88%] sm:max-w-[min(60%,38rem)]"
            : "max-w-[min(60%,38rem)]",
          isOutgoing ? "items-end" : isAudio ? "items-start" : "",
        )}
      >
        <div
          className={cn(
            "flex flex-col rounded-[var(--radius-bubble)] px-4 py-2 shadow-sm",
            isOutgoing
              ? "rounded-br-md bg-message-outgoing text-message-outgoing-foreground"
              : "rounded-bl-md bg-message-incoming text-message-incoming-foreground",
          )}
        >
          {renderBubbleContent(message, isOutgoing)}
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
                alt=""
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
