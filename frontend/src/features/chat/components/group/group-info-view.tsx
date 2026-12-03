import { useEffect, useRef, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useMe } from "@/features/auth";
import type { UserSearchResult } from "@/features/users";
import { getErrorMessage } from "@/lib/api-error";
import { Button, InputField, Spinner } from "@/shared/components";
import {
  useAddGroupMembers,
  useConversation,
  useDeleteGroup,
  useLeaveGroup,
  useRemoveGroupMember,
  useSetGroupMemberRole,
  useUpdateGroupName,
} from "../../hooks";
import {
  conversationTitle,
  groupMemberMaxCount,
  groupNameMaxLength,
  memberCountLabel,
} from "../../lib/conversations";
import type { ConversationMember } from "../../types";
import { ConversationListStatus } from "../conversation-list-status";
import { GroupAvatar } from "./group-avatar";
import { GroupMemberList } from "./group-member-list";
import { GroupMemberPicker } from "./group-member-picker";

type GroupInfoViewProps = {
  conversationId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Confirmation =
  | { type: "remove"; member: ConversationMember }
  | { type: "leave" }
  | { type: "delete" };

export function GroupInfoView({
  conversationId,
  name,
  open,
  onOpenChange,
}: GroupInfoViewProps) {
  const { data: me } = useMe();
  const conversationQuery = useConversation(conversationId);
  const conversation = conversationQuery.data;
  const title =
    conversation?.type === "group" ? conversationTitle(conversation) : name;
  const members =
    conversation?.type === "group" ? conversation.members : undefined;
  const membersLoaded = Array.isArray(members);
  const currentMember = members?.find((member) => member.id === me?.id);
  const isAdmin = currentMember?.role === "admin";
  const requestedWhileOpen = useRef(false);
  const [editedName, setEditedName] = useState(title);
  const [nameError, setNameError] = useState<string>();
  const [addingMembers, setAddingMembers] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<UserSearchResult[]>(
    [],
  );
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const addMembers = useAddGroupMembers(conversationId);
  const removeMember = useRemoveGroupMember(conversationId);
  const leaveGroup = useLeaveGroup(conversationId);
  const setMemberRole = useSetGroupMemberRole(conversationId);
  const updateName = useUpdateGroupName(conversationId);
  const deleteGroup = useDeleteGroup(conversationId);
  const isMutationPending =
    addMembers.isPending ||
    removeMember.isPending ||
    leaveGroup.isPending ||
    setMemberRole.isPending ||
    updateName.isPending ||
    deleteGroup.isPending;
  const remainingCapacity = members
    ? Math.max(0, groupMemberMaxCount + 1 - members.length)
    : 0;

  useEffect(() => {
    setEditedName(title);
  }, [title]);

  useEffect(() => {
    if (!open) {
      requestedWhileOpen.current = false;
      return;
    }
    if (
      membersLoaded ||
      conversationQuery.isPending ||
      conversationQuery.isFetching ||
      requestedWhileOpen.current
    ) {
      return;
    }

    requestedWhileOpen.current = true;
    void conversationQuery.refetch();
  }, [
    conversationQuery.isFetching,
    conversationQuery.isPending,
    conversationQuery.refetch,
    membersLoaded,
    open,
  ]);

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = editedName.trim();
    if (trimmedName.length < 1 || trimmedName.length > groupNameMaxLength) {
      setNameError(
        `Group name must be between 1 and ${groupNameMaxLength} characters.`,
      );
      return;
    }
    setNameError(undefined);
    updateName.mutate(trimmedName);
  }

  function confirmAction() {
    if (!confirmation || isMutationPending) return;
    const action = confirmation;
    setConfirmation(null);

    if (action.type === "remove") {
      removeMember.mutate(action.member.id);
    } else if (action.type === "leave") {
      onOpenChange(false);
      leaveGroup.mutate(undefined);
    } else {
      onOpenChange(false);
      deleteGroup.mutate(undefined);
    }
  }

  return (
    <>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-[#17121f]/40 motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex max-h-[min(36rem,calc(100%-2rem))] w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-surface text-foreground shadow-xl outline-none motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0">
            <div className="flex items-center justify-between px-3 pt-3">
              <p className="px-1 text-xs font-medium tracking-wide text-primary">
                Group info
              </p>
              <Dialog.Close
                aria-label={`Close info for ${title}`}
                className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X aria-hidden="true" className="size-4" />
              </Dialog.Close>
            </div>
            <div className="flex flex-col items-center bg-secondary/45 px-5 pt-3 pb-5">
              <GroupAvatar
                size="xl"
                className="size-20 border-transparent bg-primary text-2xl text-primary-foreground"
              />
              <Dialog.Title className="mt-3 max-w-full truncate font-heading text-lg font-semibold">
                {title}
              </Dialog.Title>
              <p className="mt-1 text-sm text-muted-foreground">
                {members ? memberCountLabel(members.length) : "Group"}
              </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {isAdmin && membersLoaded ? (
                <div className="flex flex-col gap-4 border-b border-border px-4 py-4">
                  <form className="flex items-end gap-2" onSubmit={saveName}>
                    <InputField
                      label="Group name"
                      value={editedName}
                      maxLength={groupNameMaxLength}
                      autoComplete="off"
                      disabled={isMutationPending}
                      error={nameError}
                      onValueChange={(value) => {
                        setEditedName(value);
                        setNameError(undefined);
                      }}
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={
                        isMutationPending ||
                        editedName.trim() === (conversation?.name ?? "")
                      }
                    >
                      Save
                    </Button>
                  </form>
                  <section className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold">Members</h2>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isMutationPending || remainingCapacity === 0}
                        onClick={() => {
                          setAddingMembers((adding) => !adding);
                          setSelectedMembers([]);
                        }}
                      >
                        {addingMembers ? "Cancel" : "Add members"}
                      </Button>
                    </div>
                    {remainingCapacity === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        This group has reached the 50-member limit.
                      </p>
                    ) : null}
                    {addingMembers ? (
                      <div className="flex flex-col gap-3">
                        <GroupMemberPicker
                          selected={selectedMembers}
                          onSelectedChange={setSelectedMembers}
                          excludedIds={
                            new Set((members ?? []).map((member) => member.id))
                          }
                          maxSelected={remainingCapacity}
                          required={false}
                          emptySelectionMessage="Choose the people to add."
                          disabled={isMutationPending}
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            isMutationPending || selectedMembers.length === 0
                          }
                          onClick={() => {
                            addMembers.mutate(
                              selectedMembers.map((member) => member.id),
                              {
                                onSuccess: () => {
                                  setSelectedMembers([]);
                                  setAddingMembers(false);
                                },
                              },
                            );
                          }}
                        >
                          {addMembers.isPending ? (
                            <Spinner size="sm" label="" />
                          ) : null}
                          Add selected
                        </Button>
                      </div>
                    ) : null}
                  </section>
                </div>
              ) : null}
              <GroupMemberSection
                members={membersLoaded ? members : undefined}
                isLoading={
                  !membersLoaded &&
                  (conversationQuery.isPending || conversationQuery.isFetching)
                }
                isError={conversationQuery.isError && !membersLoaded}
                errorMessage={getErrorMessage(conversationQuery.error)}
                isFetching={conversationQuery.isFetching}
                onRetry={() => {
                  void conversationQuery.refetch();
                }}
                currentUserId={me?.id}
                canManageMembers={Boolean(isAdmin)}
                isMutationPending={isMutationPending}
                onRemoveMember={(member) =>
                  setConfirmation({ type: "remove", member })
                }
                onRoleChange={(member, role) =>
                  setMemberRole.mutate({ userId: member.id, role })
                }
              />
              {currentMember ? (
                <div className="flex flex-col gap-2 border-t border-border px-4 py-4">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isMutationPending}
                    onClick={() => setConfirmation({ type: "leave" })}
                  >
                    Leave group
                  </Button>
                  {isAdmin ? (
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={isMutationPending}
                      onClick={() => setConfirmation({ type: "delete" })}
                    >
                      Delete group
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
            <Dialog.Description className="sr-only">
              Manage members of {title}.
            </Dialog.Description>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root
        open={confirmation !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConfirmation(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[calc(var(--z-modal)+1)] bg-[#17121f]/50" />
          <Dialog.Popup
            role="alertdialog"
            aria-describedby="group-action-confirmation-description"
            className="fixed top-1/2 left-1/2 z-[calc(var(--z-modal)+1)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none"
          >
            <Dialog.Title className="font-heading text-base font-semibold">
              {confirmation?.type === "remove"
                ? "Remove member?"
                : confirmation?.type === "leave"
                  ? "Leave group?"
                  : `Delete "${title}"?`}
            </Dialog.Title>
            <Dialog.Description
              id="group-action-confirmation-description"
              className="text-sm text-muted-foreground"
            >
              {confirmation?.type === "remove"
                ? `Remove ${confirmation.member.username} from ${title}? They will lose access to this group.`
                : confirmation?.type === "leave"
                  ? `Leave ${title}? You will lose access to this group.`
                  : `Delete "${title}" for everyone? This action cannot be undone.`}
            </Dialog.Description>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isMutationPending}
                onClick={() => setConfirmation(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isMutationPending}
                onClick={confirmAction}
              >
                Confirm
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function GroupMemberSection({
  members,
  isLoading,
  isError,
  errorMessage,
  isFetching,
  onRetry,
  currentUserId,
  canManageMembers,
  isMutationPending,
  onRemoveMember,
  onRoleChange,
}: {
  members?: readonly ConversationMember[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  isFetching: boolean;
  onRetry: () => void;
  currentUserId?: string;
  canManageMembers: boolean;
  isMutationPending: boolean;
  onRemoveMember: (member: ConversationMember) => void;
  onRoleChange: (member: ConversationMember, role: "admin" | "member") => void;
}) {
  if (isError) {
    return (
      <ConversationListStatus
        title="Couldn't load members"
        message={errorMessage}
        isRetrying={isFetching}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return (
      <p
        role="status"
        className="px-4 py-8 text-center text-sm text-muted-foreground"
      >
        Loading members.
      </p>
    );
  }

  if (!members || members.length === 0) {
    return (
      <p
        role="status"
        className="px-4 py-8 text-center text-sm text-muted-foreground"
      >
        No members to show.
      </p>
    );
  }

  return (
    <GroupMemberList
      members={members}
      currentUserId={currentUserId}
      canManageMembers={canManageMembers}
      isPending={isMutationPending}
      onRemove={onRemoveMember}
      onRoleChange={onRoleChange}
    />
  );
}
