import { Popover } from "@base-ui/react/popover";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar } from "@/shared/components";
import { formatMessageTime } from "../../lib/message-time";

export type SeenReceipt = {
  id: string;
  username: string;
  avatarUrl?: string | null;
  /** Backend seen time. Omitted when the API does not provide one. */
  seenAt?: string | null;
};

type SeenReceiptsProps = {
  seenBy: readonly SeenReceipt[];
  /** Bubble color for direct-message receipts rendered inside the bubble. */
  tone?: "incoming" | "outgoing";
  /** `inline` stays in a direct bubble. `below` sits under a group bubble. */
  placement?: "inline" | "below";
  align?: "start" | "end";
};

const visibleAvatarCount = 3;

/** Latest real seen time. Ignores missing and unparseable values. */
function latestSeenAt(seenBy: readonly SeenReceipt[]) {
  let latestMs = Number.NEGATIVE_INFINITY;
  let latestIso: string | null = null;

  for (const reader of seenBy) {
    if (!reader.seenAt) continue;
    const ms = Date.parse(reader.seenAt);
    if (Number.isNaN(ms) || ms <= latestMs) continue;
    latestMs = ms;
    latestIso = reader.seenAt;
  }

  return latestIso;
}

export function SeenReceipts({
  seenBy,
  tone = "incoming",
  placement = "inline",
  align = "end",
}: SeenReceiptsProps) {
  if (seenBy.length === 0) return null;

  if (placement === "inline") {
    const names = seenBy.map((reader) => reader.username).join(", ");
    return (
      <span
        className="mt-1 flex items-center justify-end gap-1"
        aria-label={`Seen by ${names}. Read times are not provided.`}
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
    );
  }

  const visible = seenBy.slice(0, visibleAvatarCount);
  const hiddenCount = seenBy.length - visible.length;
  const names = seenBy.map((reader) => reader.username).join(", ");
  const seenAt = placement === "below" ? latestSeenAt(seenBy) : null;
  const seenTime = seenAt ? formatMessageTime(seenAt) : null;
  const below = placement === "below";

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={
          seenTime ? `Seen by ${names} at ${seenTime}` : `Seen by ${names}`
        }
        className={cn(
          "inline-flex cursor-pointer items-center rounded-full border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          below ? "gap-1.5 text-read-receipt" : "h-4",
        )}
      >
        <span
          className={cn(
            "flex items-center",
            !below &&
              (tone === "outgoing"
                ? "text-message-outgoing-foreground"
                : "text-read-receipt"),
          )}
        >
          {visible.map((reader, index) => (
            <Avatar
              key={reader.id}
              aria-hidden="true"
              alt={reader.username}
              avatarUrl={reader.avatarUrl}
              fallback={initials(reader.username) || "?"}
              size="sm"
              className={cn(
                "size-4 text-[0.45rem] leading-none text-secondary-foreground",
                below
                  ? "border border-border bg-surface"
                  : "border border-current/25 bg-secondary",
                index > 0 && "-ml-1",
              )}
            />
          ))}
          {hiddenCount > 0 ? (
            <span
              className={cn(
                "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.5rem] leading-none font-medium",
                below ? "border border-border bg-surface" : "bg-current/15",
                visible.length > 0 && "-ml-1",
              )}
            >
              +{hiddenCount}
            </span>
          ) : null}
        </span>
        {below ? (
          <span className="text-[0.6875rem] leading-none">
            Seen
            {seenAt && seenTime ? (
              <time dateTime={seenAt} className="tabular-nums">
                {" · "}
                {seenTime}
              </time>
            ) : null}
          </span>
        ) : null}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="top"
          align={align}
          sideOffset={8}
          className="z-[var(--z-dropdown)]"
        >
          <Popover.Popup className="w-[min(14rem,calc(100vw-2rem))] origin-[var(--transform-origin)] rounded-xl border border-border bg-popover px-3 py-2.5 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Popover.Title className="text-xs font-medium text-muted-foreground">
              Seen by
            </Popover.Title>
            <ul className="mt-1.5 flex max-h-48 flex-col gap-1.5 overflow-y-auto">
              {seenBy.map((reader) => (
                <li key={reader.id} className="flex min-w-0 items-center gap-2">
                  <Avatar
                    alt={reader.username}
                    avatarUrl={reader.avatarUrl}
                    fallback={initials(reader.username) || "?"}
                    size="sm"
                    className="size-6 bg-secondary text-[0.625rem]"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {reader.username}
                  </span>
                </li>
              ))}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
