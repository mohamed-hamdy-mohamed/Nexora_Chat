import {
  isRecord,
  readAxiosError,
  readFirstValidationMessage,
} from "@/lib/api-error";
import { isUserSearchQuery } from "../constants";
import { useUserSearch } from "../hooks";
import type { UserSearchResult } from "../types";
import { UserSearchResultItem } from "./user-search-result";
import { UserSearchState } from "./user-search-state";

type UserSearchResultsProps = {
  query: string;
  onSelectUser?: (user: UserSearchResult) => void;
  pendingUserId?: string;
};

function getUserSearchErrorMessage(error: unknown) {
  const failure = readAxiosError(error);
  if (failure.type === "network") {
    return "Unable to reach Nexora. Check your connection and try again.";
  }
  if (failure.type === "response" && failure.status === 401) {
    return "Sign in again to search users.";
  }
  if (failure.type === "response" && failure.status === 422) {
    const data = failure.data;
    if (isRecord(data) && isRecord(data.errors)) {
      return (
        readFirstValidationMessage(data.errors) ??
        "Search query must be between 2 and 50 characters."
      );
    }
    return "Search query must be between 2 and 50 characters.";
  }
  return "Something went wrong.";
}

export function UserSearchResults({
  query,
  onSelectUser,
  pendingUserId,
}: UserSearchResultsProps) {
  const term = query.trim();
  const search = useUserSearch(term);
  const canSearch = isUserSearchQuery(term);
  const users = canSearch ? (search.data?.users ?? []) : [];

  if (search.isError) {
    return (
      <div id="user-search-results" className="flex min-h-0 flex-1 flex-col">
        <UserSearchState
          tone="error"
          title="Search failed"
          message={getUserSearchErrorMessage(search.error)}
          isRetrying={search.isFetching}
          onRetry={() => {
            void search.refetch();
          }}
        />
      </div>
    );
  }

  if (
    users.length === 0 &&
    (!canSearch || search.isPending || search.isFetching)
  ) {
    return (
      <div id="user-search-results" className="flex min-h-0 flex-1 flex-col">
        <UserSearchState
          tone="loading"
          title="Searching"
          message="Looking for users."
        />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div id="user-search-results" className="flex min-h-0 flex-1 flex-col">
        <UserSearchState
          tone="empty"
          title="No users found"
          message={`Nothing matches “${term}”.`}
        />
      </div>
    );
  }

  const countLabel =
    users.length === 1 ? "1 user found" : `${users.length} users found`;

  return (
    <div id="user-search-results" className="flex min-h-0 flex-1 flex-col">
      <p className="sr-only" role="status">
        {search.isFetching ? "Searching" : countLabel}
      </p>
      <ul
        aria-label="Users"
        aria-busy={search.isFetching}
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2 pb-2"
      >
        {users.map((user) => (
          <UserSearchResultItem
            key={user.id}
            user={user}
            disabled={Boolean(pendingUserId)}
            isSelecting={pendingUserId === user.id}
            onSelectUser={onSelectUser}
          />
        ))}
      </ul>
    </div>
  );
}
