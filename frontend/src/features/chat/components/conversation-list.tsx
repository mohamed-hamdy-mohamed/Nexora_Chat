import { getErrorMessage } from "@/lib/api-error";
import { Spinner } from "@/shared/components";
import { useConversations } from "../hooks";
import { ConversationEmptyState } from "./conversation-empty-state";
import { ConversationListItem } from "./conversation-list-item";
import { ConversationListStatus } from "./conversation-list-status";

export function ConversationList({
  unreadCounts = {},
  filter = "all",
}: {
  unreadCounts?: Record<string, number>;
  filter?: "all" | "unread";
}) {
  const conversations = useConversations();

  const items = conversations.data ?? [];
  const visibleItems =
    filter === "unread"
      ? items.filter((conversation) => (unreadCounts[conversation.id] ?? 0) > 0)
      : items;

  if (conversations.isError) {
    return (
      <ConversationListStatus
        title="Couldn't load conversations"
        message={getErrorMessage(conversations.error)}
        isRetrying={conversations.isFetching}
        onRetry={() => {
          void conversations.refetch();
        }}
      />
    );
  }

  if (
    items.length === 0 &&
    (conversations.isPending || conversations.isFetching)
  ) {
    return (
      <div
        role="status"
        className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center"
      >
        <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Spinner label="" />
        </span>
        <h2 className="font-heading text-base font-semibold text-foreground">
          Loading
        </h2>
        <p className="mt-1.5 max-w-56 text-sm leading-relaxed text-muted-foreground">
          Fetching conversations.
        </p>
      </div>
    );
  }

  if (visibleItems.length === 0) {
    return (
      <ConversationEmptyState
        query=""
        emptyUnread={filter === "unread" && items.length > 0}
      />
    );
  }

  return (
    <ul
      aria-label="Conversation list"
      aria-busy={conversations.isFetching}
      className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2 pb-2"
    >
      {visibleItems.map((conversation) => (
        <ConversationListItem
          key={conversation.id}
          conversation={conversation}
          unreadCount={unreadCounts[conversation.id] ?? 0}
        />
      ))}
    </ul>
  );
}
