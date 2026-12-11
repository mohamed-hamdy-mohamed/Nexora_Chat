import {
  UserMessageBubble,
  type MessageBubbleProps,
} from "./user-message-bubble";

export type { SeenReceipt } from "./seen-receipts";

export function MessageBubble({
  message,
  senderLabel,
  senderAvatarUrl = null,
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

  return (
    <UserMessageBubble
      message={message}
      senderLabel={senderLabel}
      senderAvatarUrl={senderAvatarUrl}
      seenBy={seenBy}
      isGroup={isGroup}
    />
  );
}
