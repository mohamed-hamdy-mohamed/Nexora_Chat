import { Check } from "lucide-react";
import type { UserSearchResult } from "@/features/users";
import { useUserSearch, isUserSearchQuery } from "@/features/users";
import { getErrorMessage } from "@/lib/api-error";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Button, Spinner } from "@/shared/components";

type GroupMemberSearchResultsProps = {
  query: string;
  excludedIds: ReadonlySet<string>;
  selectedIds: ReadonlySet<string>;
  disabled: boolean;
  onToggle: (user: UserSearchResult) => void;
};

export function GroupMemberSearchResults({
  query,
  excludedIds,
  selectedIds,
  disabled,
  onToggle,
}: GroupMemberSearchResultsProps) {
  const term = query.trim();
  const canSearch = isUserSearchQuery(term);
  const search = useUserSearch(term);
  const users = canSearch
    ? (search.data?.users ?? []).filter((user) => !excludedIds.has(user.id))
    : [];

  if (search.isError) {
    return (
      <div role="alert" className="px-2 py-6 text-center">
        <p className="text-sm text-destructive">
          {getErrorMessage(search.error)}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-3"
          disabled={search.isFetching}
          aria-busy={search.isFetching}
          onClick={() => void search.refetch()}
        >
          {search.isFetching ? <Spinner size="sm" label="" /> : null}
          Try again
        </Button>
      </div>
    );
  }

  if (!canSearch) {
    return (
      <p className="px-2 py-6 text-center text-sm text-muted-foreground">
        Search by username to add members.
      </p>
    );
  }

  if (users.length === 0 && (search.isPending || search.isFetching)) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 px-2 py-6 text-sm text-muted-foreground"
      >
        <Spinner size="sm" label="Searching users" />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <p
        role="status"
        className="px-2 py-6 text-center text-sm text-muted-foreground"
      >
        No other users found.
      </p>
    );
  }

  return (
    <ul aria-label="Users" className="flex flex-col gap-0.5">
      {users.map((user) => {
        const isSelected = selectedIds.has(user.id);
        return (
          <li key={user.id}>
            <button
              type="button"
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left motion-safe:transition-colors",
                isSelected ? "bg-secondary" : "hover:bg-secondary/70",
              )}
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onToggle(user)}
            >
              <Avatar
                aria-hidden="true"
                alt={user.username}
                avatarUrl={user.avatarUrl}
                fallback={initials(user.username) || "?"}
                size="md"
              />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                {user.username}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border",
                )}
              >
                {isSelected ? <Check className="size-3" /> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
