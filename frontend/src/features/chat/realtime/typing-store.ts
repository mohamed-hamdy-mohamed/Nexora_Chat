import { useMe } from "@/features/auth/hooks/use-me";
import { createStore } from "@/lib/create-store";

const typingTimeoutMs = 5000;
const noTypingUserIds: readonly string[] = [];

const typingStore = createStore<Record<string, string[]>>({});
const typingTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

type TypingMember = {
  id: string;
  username: string;
};

/** One label for the header, message area, and sidebar. Null means nobody else is typing. */
function formatGroupTypingLabel(
  typingUserIds: readonly string[],
  members: readonly TypingMember[] | undefined,
  currentUserId?: string,
) {
  const ids = currentUserId
    ? typingUserIds.filter((id) => id !== currentUserId)
    : typingUserIds;

  if (ids.length === 0) return null;
  if (ids.length > 2) return "Several people are typing...";

  const names = ids.map((id) => {
    const username = members
      ?.find((member) => member.id === id)
      ?.username.trim();
    return username || null;
  });

  if (ids.length === 1 && names[0]) return `${names[0]} is typing...`;
  if (ids.length === 2 && names[0] && names[1]) {
    return `${names[0]} and ${names[1]} are typing...`;
  }

  return "typing...";
}

function timeoutKey(conversationId: string, userId: string) {
  return `${conversationId}:${userId}`;
}

function clearTypingTimeout(conversationId: string, userId: string) {
  const key = timeoutKey(conversationId, userId);
  const timeout = typingTimeouts.get(key);
  if (timeout !== undefined) {
    clearTimeout(timeout);
    typingTimeouts.delete(key);
  }
}

function removeTypingUser(conversationId: string, userId: string) {
  const typingUsers = typingStore.get();
  const users = typingUsers[conversationId];
  if (!users?.includes(userId)) return;

  const remainingUsers = users.filter((id) => id !== userId);
  const next = { ...typingUsers };
  if (remainingUsers.length > 0) {
    next[conversationId] = remainingUsers;
  } else {
    delete next[conversationId];
  }
  typingStore.set(next);
}

export function updateTypingUser(
  conversationId: string,
  userId: string,
  isTyping: boolean,
) {
  clearTypingTimeout(conversationId, userId);

  if (!isTyping) {
    removeTypingUser(conversationId, userId);
    return;
  }

  const typingUsers = typingStore.get();
  const users = typingUsers[conversationId] ?? [];
  if (!users.includes(userId)) {
    typingStore.set({ ...typingUsers, [conversationId]: [...users, userId] });
  }

  typingTimeouts.set(
    timeoutKey(conversationId, userId),
    setTimeout(() => {
      typingTimeouts.delete(timeoutKey(conversationId, userId));
      removeTypingUser(conversationId, userId);
    }, typingTimeoutMs),
  );
}

export function resetTypingUsers() {
  for (const timeout of typingTimeouts.values()) {
    clearTimeout(timeout);
  }
  typingTimeouts.clear();

  if (Object.keys(typingStore.get()).length > 0) {
    typingStore.set({});
  }
}

export function useIsTyping(conversationId: string, userId?: string) {
  return typingStore.useStore((typingUsers) =>
    Boolean(userId && typingUsers[conversationId]?.includes(userId)),
  );
}

export function useGroupTypingLabel(
  conversationId: string,
  members?: readonly TypingMember[],
) {
  const { data: me } = useMe();

  return typingStore.useStore((typingUsers) =>
    formatGroupTypingLabel(
      typingUsers[conversationId] ?? noTypingUserIds,
      members,
      me?.id,
    ),
  );
}
