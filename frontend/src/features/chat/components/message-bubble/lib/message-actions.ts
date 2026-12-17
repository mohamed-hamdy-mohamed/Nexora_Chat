import type { ChatMessage } from "../../../types";

const editWindowMs = 15 * 60 * 1000;
const deleteForEveryoneWindowMs = 2 * 24 * 60 * 60 * 1000;

function withinWindow(iso: string, windowMs: number) {
  const sentAt = Date.parse(iso);
  return Number.isFinite(sentAt) && Date.now() - sentAt <= windowMs;
}

export function getMessageActions(
  message: ChatMessage,
  { isOutgoing, readOnly }: { isOutgoing: boolean; readOnly: boolean },
) {
  const canQuote = message.type !== "system" && !message.deleted;
  return {
    reply: canQuote && !readOnly,
    forward: canQuote,
    copy: message.type === "text",
    edit:
      isOutgoing &&
      (message.type === "text" || message.type === "image") &&
      withinWindow(message.sentAt, editWindowMs),
    deleteForEveryone:
      isOutgoing && withinWindow(message.sentAt, deleteForEveryoneWindowMs),
  };
}
