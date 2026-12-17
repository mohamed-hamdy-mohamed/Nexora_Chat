import { UserPlus } from "lucide-react";
import type { UserSearchResult } from "@/features/users";
import { getErrorMessage } from "@/lib/api-error";
import { Button } from "@/shared/components";
import type { ConversationMember } from "../../types";
import { ConversationListStatus } from "../conversation-list/conversation-list-status";
import { GroupMemberList } from "../group/group-member-list";
import { AddMembersPanel } from "./add-members-panel";
import type { GroupMemberRowActions } from "./group-member-row";

type GroupInfoContentModel = {
  view: "members" | "add";
  groupName: string;
  members?: readonly ConversationMember[];
  isAdmin: boolean;
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isFetching: boolean;
  rowActions: GroupMemberRowActions;
  selected: UserSearchResult[];
  maxSelected: number;
  addPending: boolean;
  onShowAdd: () => void;
  onRetry: () => void;
  onSelectedChange: (members: UserSearchResult[]) => void;
  onBack: () => void;
  onAdd: () => void;
};

type GroupInfoContentProps = { model: GroupInfoContentModel };

export function GroupInfoContent({ model }: GroupInfoContentProps) {
  if (model.view === "add") {
    return (
      <AddMembersPanel
        selected={model.selected}
        excludedIds={new Set((model.members ?? []).map((member) => member.id))}
        maxSelected={model.maxSelected}
        isPending={model.addPending}
        onSelectedChange={model.onSelectedChange}
        actions={{ onBack: model.onBack, onAdd: model.onAdd }}
      />
    );
  }

  return (
    <section aria-label="Group members">
      {model.isAdmin && model.members ? (
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="font-heading text-sm font-semibold">Members</h2>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={model.maxSelected === 0 || model.addPending}
            onClick={model.onShowAdd}
          >
            <UserPlus aria-hidden="true" />
            Add people
          </Button>
        </div>
      ) : null}
      {model.isError && !model.members ? (
        <ConversationListStatus
          title="Couldn't load members"
          message={getErrorMessage(model.error)}
          isRetrying={model.isFetching}
          onRetry={model.onRetry}
        />
      ) : model.isLoading ? (
        <p
          role="status"
          className="px-4 py-8 text-center text-sm text-muted-foreground"
        >
          Loading members.
        </p>
      ) : model.members?.length ? (
        <GroupMemberList
          members={model.members}
          groupName={model.groupName}
          actions={model.rowActions}
        />
      ) : (
        <p
          role="status"
          className="px-4 py-8 text-center text-sm text-muted-foreground"
        >
          No members to show.
        </p>
      )}
    </section>
  );
}
