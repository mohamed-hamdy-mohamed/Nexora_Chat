import type { ChatMessage } from "../types";
import { AudioMessagePlayer } from "./audio-message-player";

export type BubbleMessage = Exclude<ChatMessage, { type: "system" }>;

type MessageBubbleContentProps = {
  message: BubbleMessage;
  isOutgoing: boolean;
  onOpenImage: () => void;
};

export function MessageBubbleContent({
  message,
  isOutgoing,
  onOpenImage,
}: MessageBubbleContentProps) {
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
