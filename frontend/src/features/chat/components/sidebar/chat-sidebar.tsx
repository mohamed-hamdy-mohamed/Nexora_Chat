import { useState } from "react";
import toast from "react-hot-toast";
import {
  UserSearchResults,
  userSearchMaxLength,
  useDebouncedUserSearchQuery,
  type UserSearchResult,
} from "@/features/users";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { SearchInput } from "@/shared/components";
import { useConversations, useStartDirectConversation } from "../../hooks";
import { ConversationList } from "../conversation-list";
import { CreateGroupDialog } from "../group";
import { SidebarBrand } from "./sidebar-brand";

type ChatSidebarProps = {
  className?: string;
};

export function ChatSidebar({ className }: ChatSidebarProps) {
  const conversations = useConversations();
  const [query, setQuery] = useState<string>("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const {
    debouncedQuery,
    isQueryValid: showUserSearch,
    isDebouncedQueryValid,
  } = useDebouncedUserSearchQuery(query);
  const searchTerm = isDebouncedQueryValid ? debouncedQuery : "";
  const startDirect = useStartDirectConversation();
  const unreadTotal = (conversations.data ?? []).filter(
    (conversation) => conversation.unreadCount > 0,
  ).length;

  function openDirectConversation(user: UserSearchResult) {
    if (startDirect.isPending) {
      return;
    }

    startDirect.mutate(user.id, {
      onError: (error) => {
        toast.error(getErrorMessage(error));
      },
    });
  }

  return (
    <aside
      data-slot="chat-sidebar"
      aria-label="Conversations sidebar"
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden text-foreground md:w-auto md:shrink-0",
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-surface-sidebar pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:w-[var(--layout-sidebar)] md:pb-0">
          <div className="shrink-0 px-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-4">
            <div className="flex items-center justify-between gap-3 pb-2">
              <SidebarBrand />
              <CreateGroupDialog />
            </div>
            <SearchInput
              value={query}
              onValueChange={setQuery}
              onClear={() => setQuery("")}
              maxLength={userSearchMaxLength}
              placeholder="Search"
              aria-label="Search users"
              aria-controls={showUserSearch ? "user-search-results" : undefined}
              clearLabel="Clear user search"
              autoComplete="off"
              spellCheck={false}
              size="sm"
              className="rounded-full shadow-sm [&_[data-slot=input]]:h-10 [&_[data-slot=input]]:rounded-full [&_[data-slot=input]]:bg-surface"
            />
            {!showUserSearch ? (
              <div
                role="group"
                aria-label="Filter conversations"
                className="flex gap-2 py-3"
              >
                <button
                  type="button"
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors",
                    filter === "all"
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface text-foreground hover:bg-accent/50",
                  )}
                >
                  All chats
                </button>
                <button
                  type="button"
                  aria-pressed={filter === "unread"}
                  onClick={() => setFilter("unread")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors",
                    filter === "unread"
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface text-foreground hover:bg-accent/50",
                  )}
                >
                  Unread {unreadTotal}
                </button>
              </div>
            ) : null}
          </div>
          {showUserSearch ? (
            <UserSearchResults
              query={searchTerm}
              pendingUserId={
                startDirect.isPending ? startDirect.variables : undefined
              }
              onSelectUser={openDirectConversation}
            />
          ) : (
            <ConversationList filter={filter} />
          )}
        </section>
      </div>
    </aside>
  );
}
