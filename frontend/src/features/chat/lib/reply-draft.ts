import { useSyncExternalStore } from "react";

export type ReplyDraft = {
  messageId: string;
  senderName: string;
  type: "text" | "audio" | "image";
  snippet: string;
  imageUrl: string | null;
};

export type EditDraft = {
  messageId: string;
  text: string;
};

const drafts = new Map<string, ReplyDraft>();
const edits = new Map<string, EditDraft>();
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
  edits.delete(conversationId);
  emit();
}

export function clearReplyDraft(conversationId: string) {
  if (!drafts.delete(conversationId)) return;
  emit();
}

export function getEditDraft(conversationId: string) {
  return edits.get(conversationId) ?? null;
}

export function setEditDraft(conversationId: string, draft: EditDraft) {
  edits.set(conversationId, draft);
  drafts.delete(conversationId);
  emit();
}

export function clearEditDraft(conversationId: string) {
  if (!edits.delete(conversationId)) return;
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

export function useEditDraft(conversationId: string) {
  return useSyncExternalStore(
    subscribe,
    () => edits.get(conversationId) ?? null,
    () => null,
  );
}
