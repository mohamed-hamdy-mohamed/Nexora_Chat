import { useSyncExternalStore } from "react";

let unreadCounts: Record<string, number> = {};
const unreadListeners = new Set<() => void>();

function publishUnread(next: Record<string, number>) {
  unreadCounts = next;
  for (const listener of unreadListeners) {
    listener();
  }
}

export function incrementUnread(conversationId: string) {
  publishUnread({
    ...unreadCounts,
    [conversationId]: (unreadCounts[conversationId] ?? 0) + 1,
  });
}

export function clearUnread(conversationId: string) {
  if (!unreadCounts[conversationId]) return;
  const next = { ...unreadCounts };
  delete next[conversationId];
  publishUnread(next);
}

export function resetUnread() {
  if (Object.keys(unreadCounts).length === 0) return;
  publishUnread({});
}

function subscribeUnread(listener: () => void) {
  unreadListeners.add(listener);
  return () => {
    unreadListeners.delete(listener);
  };
}

function getUnreadCounts() {
  return unreadCounts;
}

export function useUnreadCounts() {
  return useSyncExternalStore(
    subscribeUnread,
    getUnreadCounts,
    getUnreadCounts,
  );
}
