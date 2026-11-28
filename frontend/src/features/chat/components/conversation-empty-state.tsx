import { MessagesSquare, Search } from "lucide-react";

type ConversationEmptyStateProps = {
  query: string;
  emptyUnread?: boolean;
};

export function ConversationEmptyState({
  query,
  emptyUnread = false,
}: ConversationEmptyStateProps) {
  const searching = query.length > 0;
  const noUnreadChats = emptyUnread && !searching;

  return (
    <div
      role="status"
      className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center"
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        {searching ? (
          <Search aria-hidden="true" className="size-5" />
        ) : (
          <MessagesSquare aria-hidden="true" className="size-5" />
        )}
      </span>
      <h2 className="font-heading text-base font-semibold text-foreground">
        {searching
          ? "No matches"
          : noUnreadChats
            ? "No unread chats"
            : "No conversations yet"}
      </h2>
      <p className="mt-1.5 max-w-56 text-sm leading-relaxed break-words text-muted-foreground">
        {searching
          ? `Nothing matches “${query}”.`
          : noUnreadChats
            ? "There are no unread conversations right now."
            : "When a conversation starts, it will show up here."}
      </p>
    </div>
  );
}
