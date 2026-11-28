import { Check } from "lucide-react";
import type { UserSearchResult } from "@/features/users";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Button, Spinner } from "@/shared/components";

type GroupMemberSearchResultsProps = {
  canSearch: boolean;
  users: readonly UserSearchResult[];
  isError: boolean;
  errorMessage: string;
  isLoading: boolean;
  isRetrying: boolean;
  onRetry: () => void;
  selectedIds: ReadonlySet<string>;
  disabled: boolean;
  onToggle: (user: UserSearchResult) => void;
};

export function GroupMemberSearchResults({
  canSearch,
  users,
  isError,
  errorMessage,
  isLoading,
  isRetrying,
  onRetry,
  selectedIds,
  disabled,
  onToggle,
}: GroupMemberSearchResultsProps) {
  if (!canSearch) {
    return (
      <p className="px-2 py-6 text-center text-sm text-muted-foreground">
        Search by username to add members.
      </p>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="px-2 py-6 text-center">
        <p className="text-sm text-destructive">{errorMessage}</p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-3"
          disabled={isRetrying}
          aria-busy={isRetrying}
          onClick={onRetry}
        >
          {isRetrying ? <Spinner size="sm" label="" /> : null}
          Try again
        </Button>
      </div>
    );
  }

  if (users.length === 0 && isLoading) {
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
                alt=""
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
