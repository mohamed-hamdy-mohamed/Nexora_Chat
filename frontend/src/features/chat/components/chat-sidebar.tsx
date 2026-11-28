import { useState } from "react";
import toast from "react-hot-toast";
import { MessagesSquare } from "lucide-react";
import { NavLink } from "react-router";
import {
  isUserSearchQuery,
  useDebouncedValue,
  UserSearchResults,
  userSearchDebounceMs,
  userSearchMaxLength,
  type UserSearchResult,
} from "@/features/users";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { SearchInput } from "@/shared/components";
import { useStartDirectConversation, useUnreadCounts } from "../hooks";
import { chatPaths } from "../paths";
import { ConversationList } from "./conversation-list";
import { CreateGroupDialog } from "./group";
import { SidebarAccount } from "./sidebar-account";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarProfile } from "./sidebar-profile";

type ChatSidebarProps = {
  className?: string;
};

export function ChatSidebar({ className }: ChatSidebarProps) {
  const unreadCounts = useUnreadCounts();
  const [query, setQuery] = useState<string>("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const trimmedQuery = query.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, userSearchDebounceMs);
  const showUserSearch = isUserSearchQuery(trimmedQuery);
  const searchTerm = isUserSearchQuery(debouncedQuery) ? debouncedQuery : "";
  const startDirect = useStartDirectConversation();
  const unreadTotal = Object.values(unreadCounts).filter(
    (count) => count > 0,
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
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav
          aria-label="Primary navigation"
          className="hidden w-[var(--layout-sidebar-collapsed)] shrink-0 flex-col items-center border-r border-sidebar-border bg-surface-sidebar px-2 py-3 md:flex"
        >
          <SidebarProfile compact />
          <NavLink
            to={chatPaths.home}
            aria-label="Chats"
            title="Chats"
            className={({ isActive }) =>
              cn(
                "mt-5 inline-flex size-10 items-center justify-center rounded-xl text-sidebar-foreground motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)]",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-sidebar-accent",
              )
            }
          >
            <MessagesSquare aria-hidden="true" className="size-5" />
          </NavLink>
          <SidebarAccount compact />
        </nav>
        <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-surface-sidebar md:w-[var(--layout-sidebar)] md:flex-none">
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
              className="[&_[data-slot=input]]:h-10 [&_[data-slot=input]]:rounded-full [&_[data-slot=input]]:border-transparent [&_[data-slot=input]]:bg-surface [&_[data-slot=input]]:shadow-sm"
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
            <ConversationList unreadCounts={unreadCounts} filter={filter} />
          )}
          <div className="md:hidden">
            <SidebarAccount />
          </div>
        </section>
      </div>
    </aside>
  );
}
