import { useState } from "react";
import { useMe } from "@/features/auth";
import {
  isUserSearchQuery,
  useDebouncedValue,
  useUserSearch,
  userSearchDebounceMs,
  userSearchMaxLength,
  type UserSearchResult,
} from "@/features/users";
import { getErrorMessage } from "@/lib/api-error";
import { SearchInput } from "@/shared/components";
import { groupMemberMaxCount } from "../../lib/conversations";
import { GroupMemberSearchResults } from "./group-member-search-results";

type GroupMemberPickerProps = {
  selected: readonly UserSearchResult[];
  onSelectedChange: (members: UserSearchResult[]) => void;
  excludedIds?: ReadonlySet<string>;
  maxSelected?: number;
  required?: boolean;
  emptySelectionMessage?: string;
  disabled?: boolean;
};

export function GroupMemberPicker({
  selected,
  onSelectedChange,
  excludedIds = new Set(),
  maxSelected = groupMemberMaxCount,
  required = true,
  emptySelectionMessage = "You are added automatically. Choose at least one other person.",
  disabled = false,
}: GroupMemberPickerProps) {
  const { data: me } = useMe();
  const [query, setQuery] = useState("");
  const [limitMessage, setLimitMessage] = useState<string | undefined>();
  const trimmedQuery = query.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, userSearchDebounceMs);
  const search = useUserSearch(debouncedQuery);
  const canSearch = isUserSearchQuery(trimmedQuery);
  const selectedIds = new Set(selected.map((user) => user.id));
  const users = canSearch
    ? (search.data?.users ?? []).filter(
        (user) => user.id !== me?.id && !excludedIds.has(user.id),
      )
    : [];

  function toggle(user: UserSearchResult) {
    if (disabled) {
      return;
    }

    if (selectedIds.has(user.id)) {
      setLimitMessage(undefined);
      onSelectedChange(selected.filter((member) => member.id !== user.id));
      return;
    }

    if (selected.length >= maxSelected) {
      setLimitMessage(
        maxSelected === groupMemberMaxCount
          ? `Choose between 1 and ${groupMemberMaxCount} members.`
          : `Choose up to ${maxSelected} members.`,
      );
      return;
    }

    setLimitMessage(undefined);
    onSelectedChange([...selected, user]);
  }

  return (
    <div className="flex flex-col gap-2">
      <p
        id="group-members-label"
        className="text-sm font-medium text-foreground"
      >
        Members
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-destructive">
            *
          </span>
        ) : null}
      </p>
      {selected.length > 0 ? (
        <ul aria-label="Selected members" className="flex flex-wrap gap-2">
          {selected.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
                aria-label={`Remove ${user.username}`}
                disabled={disabled}
                onClick={() => toggle(user)}
              >
                <span className="truncate">{user.username}</span>
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{emptySelectionMessage}</p>
      )}
      <SearchInput
        value={query}
        onValueChange={setQuery}
        onClear={() => setQuery("")}
        maxLength={userSearchMaxLength}
        placeholder="Search users"
        aria-labelledby="group-members-label"
        clearLabel="Clear member search"
        autoComplete="off"
        spellCheck={false}
        size="sm"
        disabled={disabled}
      />
      <div className="min-h-24" aria-busy={canSearch && search.isFetching}>
        <GroupMemberSearchResults
          canSearch={canSearch}
          users={users}
          isError={canSearch && search.isError}
          errorMessage={getErrorMessage(search.error)}
          isLoading={
            canSearch &&
            (search.isPending ||
              search.isFetching ||
              !isUserSearchQuery(debouncedQuery))
          }
          isRetrying={search.isFetching}
          onRetry={() => {
            void search.refetch();
          }}
          selectedIds={selectedIds}
          disabled={disabled}
          onToggle={toggle}
        />
      </div>
      {limitMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {limitMessage}
        </p>
      ) : null}
    </div>
  );
}
