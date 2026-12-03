import { useId, useState } from "react";
import { useMe } from "@/features/auth";
import {
  useDebouncedUserSearchQuery,
  userSearchMaxLength,
  type UserSearchResult,
} from "@/features/users";
import { SearchInput } from "@/shared/components";
import { groupMemberMaxCount } from "../../lib/conversations";
import { GroupMemberSearchResults } from "./group-member-search-results";

const EMPTY_EXCLUDED_IDS: ReadonlySet<string> = new Set();

type GroupMemberPickerProps = {
  selected: readonly UserSearchResult[];
  onSelectedChange: (members: UserSearchResult[]) => void;
  excludedIds?: ReadonlySet<string>;
  maxSelected?: number;
  disabled?: boolean;
  hint?: string;
};

export function GroupMemberPicker({
  selected,
  onSelectedChange,
  excludedIds = EMPTY_EXCLUDED_IDS,
  maxSelected = groupMemberMaxCount,
  disabled = false,
  hint,
}: GroupMemberPickerProps) {
  const { data: me } = useMe();
  const labelId = useId();
  const [query, setQuery] = useState("");
  const [limitMessage, setLimitMessage] = useState<string>();
  const { debouncedQuery } = useDebouncedUserSearchQuery(query);
  const selectedIds = new Set(selected.map((user) => user.id));
  const searchExcludedIds = new Set(excludedIds);
  if (me?.id) searchExcludedIds.add(me.id);

  function toggle(user: UserSearchResult) {
    if (disabled) return;

    if (selectedIds.has(user.id)) {
      setLimitMessage(undefined);
      onSelectedChange(selected.filter((member) => member.id !== user.id));
      return;
    }

    if (selected.length >= maxSelected) {
      setLimitMessage(`You can add up to ${maxSelected} people.`);
      return;
    }

    setLimitMessage(undefined);
    onSelectedChange([...selected, user]);
  }

  return (
    <div className="flex flex-col gap-2">
      <p id={labelId} className="text-sm font-medium text-foreground">
        Members
      </p>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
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
      ) : null}
      <SearchInput
        value={query}
        onValueChange={setQuery}
        onClear={() => setQuery("")}
        maxLength={userSearchMaxLength}
        placeholder="Search users"
        aria-labelledby={labelId}
        clearLabel="Clear member search"
        autoComplete="off"
        spellCheck={false}
        size="sm"
        disabled={disabled}
      />
      <div className="min-h-24">
        <GroupMemberSearchResults
          query={debouncedQuery}
          excludedIds={searchExcludedIds}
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
