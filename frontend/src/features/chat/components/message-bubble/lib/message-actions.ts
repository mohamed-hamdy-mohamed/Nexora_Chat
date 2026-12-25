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

export function canCopyVisibleText(message: ChatMessage) {
  if (message.deleted) return false;
  if (message.type === "text") return message.body.length > 0;
  return message.type === "image" && Boolean(message.body);
}

export async function copyPlainText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to the textarea path when the clipboard API rejects.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);
  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!copied) throw new Error("copy failed");
}
