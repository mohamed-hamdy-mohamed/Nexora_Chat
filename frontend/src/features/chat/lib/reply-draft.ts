import { useSyncExternalStore } from "react";

export type ReplyDraft = {
  messageId: string;
  senderName: string;
  type: "text" | "audio" | "image";
  snippet: string;
  imageUrl: string | null;
};

const drafts = new Map<string, ReplyDraft>();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getReplyDraft(conversationId: string) {
  return drafts.get(conversationId) ?? null;
}

export function setReplyDraft(conversationId: string, draft: ReplyDraft) {
  drafts.set(conversationId, draft);
  emit();
}

export function clearReplyDraft(conversationId: string) {
  if (!drafts.delete(conversationId)) return;
  emit();
}

export function replySnippetText(
  type: ReplyDraft["type"] | "system",
  snippet: string,
) {
  const text = snippet.trim();
  if (text) return text;
  if (type === "image") return "Photo";
  if (type === "audio") return "Voice message";
  return "";
}

export function useReplyDraft(conversationId: string) {
  return useSyncExternalStore(
    subscribe,
    () => drafts.get(conversationId) ?? null,
    () => null,
  );
}
