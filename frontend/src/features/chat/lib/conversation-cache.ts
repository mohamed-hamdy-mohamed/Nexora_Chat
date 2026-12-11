import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { ConversationListItem } from "../types";

type AnotherUser = NonNullable<ConversationListItem["anotherUser"]>;
type Updater = (conversation: ConversationListItem) => ConversationListItem;

/** Compares conversations by newest message time; returns the sort-order number. */
const byNewestMessage = (a: ConversationListItem, b: ConversationListItem) =>
  (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? "");

/**
 * Applies `updater` to every cached copy of conversation data:
 * the sidebar list and each single-conversation query that was opened.
 * Updaters must return the SAME object when nothing changed, so React skips re-rendering.
 * Returns nothing.
 */
function updateConversationCaches(
  queryClient: QueryClient,
  currentUserId: string,
  updater: Updater,
) {
  queryClient.setQueryData<ConversationListItem[]>(
    queryKeys.conversations(currentUserId),
    (list) => list?.map(updater),
  );
  queryClient.setQueriesData<ConversationListItem>(
    { queryKey: queryKeys.conversationDetails(currentUserId) },
    (conversation) => (conversation ? updater(conversation) : conversation),
  );
}

function withUserPatch<T extends AnotherUser>(
  target: T,
  patch: Partial<AnotherUser>,
): T {
  for (const key of Object.keys(patch) as (keyof AnotherUser)[]) {
    if (target[key] !== patch[key]) {
      return { ...target, ...patch };
    }
  }
  return target;
}

/** Builds an updater that patches anotherUser and the matching members[] entry. */
const patchAnotherUser =
  (userId: string, patch: Partial<AnotherUser>): Updater =>
  (conversation) => {
    const { anotherUser, members } = conversation;
    const nextAnotherUser =
      anotherUser?.id === userId
        ? withUserPatch(anotherUser, patch)
        : anotherUser;
    let membersChanged = false;
    const nextMembers = members?.map((member) => {
      if (member.id !== userId) return member;
      const next = withUserPatch(member, patch);
      if (next !== member) membersChanged = true;
      return next;
    });

    if (nextAnotherUser === anotherUser && !membersChanged) return conversation;

    return {
      ...conversation,
      anotherUser: nextAnotherUser,
      ...(membersChanged ? { members: nextMembers } : {}),
    };
  };

/** Updates one user's avatar on direct peers and cached group members. */
export function setAnotherUserAvatar(
  queryClient: QueryClient,
  currentUserId: string,
  userId: string,
  avatarUrl: string | null,
) {
  updateConversationCaches(
    queryClient,
    currentUserId,
    patchAnotherUser(userId, { avatarUrl }),
  );
}

/** Updates a group conversation photo in the sidebar list and open details. */
export function setConversationAvatar(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
  avatarUrl: string | null,
) {
  updateConversationCaches(queryClient, currentUserId, (conversation) => {
    if (
      conversation.id !== conversationId ||
      conversation.avatarUrl === avatarUrl
    ) {
      return conversation;
    }
    return { ...conversation, avatarUrl };
  });
}

/** Marks the conversation list stale for refetching; returns nothing. */
export function invalidateConversations(
  queryClient: QueryClient,
  currentUserId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: queryKeys.conversations(currentUserId),
  });
}

/**
 * Updates the latest message fields of a conversation in the sidebar list
 * and moves it to the top.
 * Returns false when the conversation is not in the list yet (the caller should
 * then call invalidateConversations to load it).
 */
export function bumpConversation(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
  lastMessageAt: string,
  lastMessagePreview: string,
): boolean {
  const list = queryClient.getQueryData<ConversationListItem[]>(
    queryKeys.conversations(currentUserId),
  );
  if (!list?.some((conversation) => conversation.id === conversationId)) {
    return false;
  }

  queryClient.setQueryData<ConversationListItem[]>(
    queryKeys.conversations(currentUserId),
    list
      .map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, lastMessageAt, lastMessagePreview }
          : conversation,
      )
      .sort(byNewestMessage),
  );
  return true;
}

function patchConversationUnread(
  queryClient: QueryClient,
  conversationId: string,
  nextCount: (current: number) => number,
) {
  queryClient.setQueriesData<ConversationListItem[]>(
    {
      queryKey: ["conversations"],
      predicate: (query) => query.queryKey[2] === "list",
    },
    (list) => {
      if (!list) return list;

      let changed = false;
      const next = list.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;
        const unreadCount = nextCount(conversation.unreadCount ?? 0);
        if (unreadCount === (conversation.unreadCount ?? 0)) return conversation;
        changed = true;
        return { ...conversation, unreadCount };
      });

      return changed ? next : list;
    },
  );
}

/** Adds one to a conversation's unread count in the sidebar list; returns nothing. */
export function incrementUnread(
  queryClient: QueryClient,
  conversationId: string,
) {
  patchConversationUnread(queryClient, conversationId, (count) => count + 1);
}

/** Sets a conversation's unread count to zero in the sidebar list; returns nothing. */
export function clearUnread(queryClient: QueryClient, conversationId: string) {
  patchConversationUnread(queryClient, conversationId, () => 0);
}

/** Updates a user's presence on direct peers and cached group members; returns nothing. */
export function setAnotherUserPresence(
  queryClient: QueryClient,
  currentUserId: string,
  userId: string,
  online: boolean,
) {
  updateConversationCaches(queryClient, currentUserId, (conversation) => {
    const next = patchAnotherUser(userId, { isOnline: online })(conversation);
    const members = next.members;
    if (
      !members?.some(
        (member) => member.id === userId && member.isOnline !== online,
      )
    ) {
      return next;
    }

    return {
      ...next,
      members: members.map((member) =>
        member.id === userId ? { ...member, isOnline: online } : member,
      ),
    };
  });
}

/** Updates one member's read cursor in one conversation; returns nothing. */
export function setAnotherUserLastReadMessage(
  queryClient: QueryClient,
  currentUserId: string,
  conversationId: string,
  userId: string,
  lastReadMessageId: string,
) {
  const patchPeer = patchAnotherUser(userId, { lastReadMessageId });

  updateConversationCaches(queryClient, currentUserId, (conversation) => {
    if (conversation.id !== conversationId) return conversation;

    const next = patchPeer(conversation);
    const members = next.members;
    if (
      !members?.some(
        (member) =>
          member.id === userId &&
          member.lastReadMessageId !== lastReadMessageId,
      )
    ) {
      return next;
    }

    return {
      ...next,
      members: members.map((member) =>
        member.id === userId ? { ...member, lastReadMessageId } : member,
      ),
    };
  });
}
