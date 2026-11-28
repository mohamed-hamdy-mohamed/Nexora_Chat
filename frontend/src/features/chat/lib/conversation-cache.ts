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
function updateConversationCaches(queryClient: QueryClient, updater: Updater) {
  queryClient.setQueryData<ConversationListItem[]>(
    queryKeys.conversations,
    (list) => list?.map(updater),
  );
  queryClient.setQueriesData<ConversationListItem>(
    { queryKey: queryKeys.conversationDetails },
    (conversation) => (conversation ? updater(conversation) : conversation),
  );
}

/** Builds an updater that patches the matching other user; returns the original conversation otherwise. */
const patchAnotherUser =
  (userId: string, patch: Partial<AnotherUser>): Updater =>
  (conversation) => {
    const { anotherUser } = conversation;
    if (anotherUser?.id !== userId) return conversation;
    return { ...conversation, anotherUser: { ...anotherUser, ...patch } };
  };

/** Marks the conversation list stale for refetching; returns nothing. */
export function invalidateConversations(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.conversations });
}

/**
 * Updates the latest message fields of a conversation in the sidebar list
 * and moves it to the top.
 * Returns false when the conversation is not in the list yet (the caller should
 * then call invalidateConversations to load it).
 */
export function bumpConversation(
  queryClient: QueryClient,
  conversationId: string,
  lastMessageAt: string,
  lastMessagePreview: string,
): boolean {
  const list = queryClient.getQueryData<ConversationListItem[]>(
    queryKeys.conversations,
  );
  if (!list?.some((conversation) => conversation.id === conversationId)) {
    return false;
  }

  queryClient.setQueryData<ConversationListItem[]>(
    queryKeys.conversations,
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

/** Updates a user's presence on direct peers and cached group members; returns nothing. */
export function setAnotherUserPresence(
  queryClient: QueryClient,
  userId: string,
  online: boolean,
) {
  updateConversationCaches(queryClient, (conversation) => {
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
  conversationId: string,
  userId: string,
  lastReadMessageId: string,
) {
  const patchPeer = patchAnotherUser(userId, { lastReadMessageId });

  updateConversationCaches(queryClient, (conversation) => {
    if (conversation.id !== conversationId) return conversation;

    const next = patchPeer(conversation);
    const members = next.members;
    if (
      !members?.some(
        (member) =>
          member.id === userId && member.lastReadMessageId !== lastReadMessageId,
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
