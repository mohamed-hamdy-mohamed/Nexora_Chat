import { ArrowLeft } from "lucide-react";
import type { UserSearchResult } from "@/features/users";
import { Button, Spinner } from "@/shared/components";
import { GroupMemberPicker } from "../group/group-member-picker";

type AddMembersPanelProps = {
  selected: UserSearchResult[];
  excludedIds: ReadonlySet<string>;
  maxSelected: number;
  isPending: boolean;
  onSelectedChange: (members: UserSearchResult[]) => void;
  actions: {
    onBack: () => void;
    onAdd: () => void;
  };
};

export function AddMembersPanel({
  selected,
  excludedIds,
  maxSelected,
  isPending,
  onSelectedChange,
  actions,
}: AddMembersPanelProps) {
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Back to group members"
          onClick={actions.onBack}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        <h2 className="font-heading text-base font-semibold">Add people</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <GroupMemberPicker
          selected={selected}
          onSelectedChange={onSelectedChange}
          excludedIds={excludedIds}
          maxSelected={maxSelected}
          disabled={isPending}
          hint="Choose the people to add."
        />
      </div>
      <Button
        type="button"
        disabled={isPending || selected.length === 0}
        aria-busy={isPending}
        onClick={actions.onAdd}
      >
        {isPending ? <Spinner size="sm" label="" /> : null}
        Add {selected.length > 0 ? `${selected.length} people` : "members"}
      </Button>
    </section>
  );
}
