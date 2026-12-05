import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import type { UserSearchResult } from "@/features/users";
import { Button } from "@/shared/components";
import { GroupDangerZone } from "./group-danger-zone";
import { GroupInfoContent } from "./group-info-content";
import { GroupInfoHeader } from "./group-info-header";
import { useGroupInfoData } from "./use-group-info-data";

type GroupInfoDialogProps = {
  conversationId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type GroupInfoView = "members" | "add";

export function GroupInfoDialog({
  conversationId,
  name,
  open,
  onOpenChange,
}: GroupInfoDialogProps) {
  const [view, setView] = useState<GroupInfoView>("members");
  const [selected, setSelected] = useState<UserSearchResult[]>([]);
  const data = useGroupInfoData(conversationId, open, name);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setView("members");
      setSelected([]);
    }
    onOpenChange(next);
  }

  function saveName(nextName: string) {
    data.updateName.mutate(nextName, {
      onSuccess: () => {
        toast.success("Group name updated");
        handleOpenChange(false);
      },
    });
  }

  function addMembers() {
    data.add.mutate(
      selected.map((member) => member.id),
      {
        onSuccess: () => {
          setSelected([]);
          setView("members");
          toast.success("Members added");
        },
      },
    );
  }

  const content = {
    view: data.isAdmin ? view : "members",
    groupName: data.groupName,
    members: data.members,
    isAdmin: data.isAdmin,
    isLoading: data.isLoading,
    isError: data.query.isError,
    error: data.query.error,
    isFetching: data.query.isFetching,
    rowActions: data.rowActions,
    selected,
    maxSelected: data.maxSelected,
    addPending: data.add.isPending,
    onShowAdd: () => setView("add"),
    onRetry: () => void data.query.refetch(),
    onSelectedChange: setSelected,
    onBack: () => setView("members"),
    onAdd: addMembers,
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-foreground/35 motion-safe:transition-opacity motion-safe:duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-[var(--z-modal)] flex h-[100dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface text-foreground shadow-xl outline-none motion-safe:transition-[transform,opacity] motion-safe:duration-200 motion-safe:ease-[var(--motion-ease)] data-ending-style:translate-y-4 data-ending-style:opacity-0 data-starting-style:translate-y-4 data-starting-style:opacity-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[min(48rem,calc(100dvh-2rem))] sm:max-h-[calc(100dvh-2rem)] sm:w-[min(28rem,calc(100%-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:data-ending-style:translate-y-0 sm:data-starting-style:translate-y-0">
          <div className="absolute right-3 top-3 z-10">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Close group info for ${data.groupName}`}
              onClick={() => handleOpenChange(false)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
          <GroupInfoHeader
            conversationId={conversationId}
            avatarUrl={data.query.data?.avatarUrl}
            name={data.groupName}
            memberCount={data.members?.length ?? 0}
            onlineCount={data.onlineCount}
            canEdit={Boolean(data.isAdmin)}
            isSaving={data.updateName.isPending}
            onSave={saveName}
          />
          <Dialog.Title className="sr-only">{data.groupName}</Dialog.Title>
          <Dialog.Description className="sr-only">
            Manage members and settings for {data.groupName}.
          </Dialog.Description>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <GroupInfoContent model={content} />
          </div>
          {data.isFormerMember ? (
            <GroupDangerZone
              groupName={data.groupName}
              canLeave={false}
              canDelete
              deleteForEveryone={false}
              pendingAction={data.deleteMembership.isPending ? "delete" : null}
              onDelete={() => data.deleteMembership.mutate(undefined)}
            />
          ) : data.currentMember ? (
            <GroupDangerZone
              groupName={data.groupName}
              canLeave
              canDelete={data.isOwner}
              pendingAction={
                data.leave.isPending
                  ? "leave"
                  : data.deleteGroup.isPending
                    ? "delete"
                    : null
              }
              onLeave={() => data.leave.mutate(undefined)}
              onDelete={() => data.deleteGroup.mutate(undefined)}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
