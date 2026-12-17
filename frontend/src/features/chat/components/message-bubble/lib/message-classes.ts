import { cn } from "@/lib/utils";

const mediaColumnClass =
  "w-[min(88%,20rem)] max-w-[88%] sm:max-w-[min(60%,38rem)]";

function columnAlignment(isOutgoing: boolean, isMedia: boolean) {
  if (isOutgoing) return "items-end";
  if (isMedia) return "items-start";
  return "";
}

export function messageColumnClass(
  isOutgoing: boolean,
  isMedia: boolean,
  editing: boolean,
) {
  return cn(
    "group relative flex flex-col",
    isMedia ? mediaColumnClass : "max-w-[min(60%,38rem)]",
    columnAlignment(isOutgoing, isMedia),
    editing && "w-[min(88%,22rem)]",
  );
}

export function messageShellClass(
  deleted: boolean,
  isOutgoing: boolean,
  isImage: boolean,
) {
  return cn(
    "flex flex-col rounded-[var(--radius-bubble)] shadow-sm",
    deleted
      ? "bg-muted px-4 py-2 text-muted-foreground"
      : isImage
        ? "px-2 pt-2 pb-2"
        : "px-4 py-2",
    deleted
      ? isOutgoing
        ? "rounded-br-md"
        : "rounded-bl-md"
      : isOutgoing
        ? "rounded-br-md bg-message-outgoing text-message-outgoing-foreground"
        : "rounded-bl-md bg-message-incoming text-message-incoming-foreground",
  );
}
