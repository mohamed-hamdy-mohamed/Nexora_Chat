import { cn } from "@/lib/utils";
import { formatMessageTime } from "../../lib/message-time";

type MessageMetaProps = {
  sentAt: string;
  senderLabel: string;
  editedAt: string | null;
  deleted: boolean;
  isOutgoing: boolean;
};

export function MessageMeta({
  sentAt,
  senderLabel,
  editedAt,
  deleted,
  isOutgoing,
}: MessageMetaProps) {
  const time = formatMessageTime(sentAt);

  return (
    <time
      dateTime={sentAt}
      className={cn(
        "mt-1.5 flex items-center justify-end gap-1.5 text-[0.6875rem] leading-none tabular-nums",
        deleted
          ? "text-muted-foreground"
          : isOutgoing
            ? "text-white/75"
            : "text-foreground/60",
      )}
    >
      <span className="sr-only">{senderLabel}, </span>
      {!deleted && editedAt ? <span>edited</span> : null}
      {time}
    </time>
  );
}
