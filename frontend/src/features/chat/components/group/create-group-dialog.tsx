import { useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { UserPlus, X } from "lucide-react";
import toast from "react-hot-toast";
import { useMe } from "@/features/auth";
import type { UserSearchResult } from "@/features/users";
import { getErrorMessage, readFieldErrors } from "@/lib/api-error";
import { Button, InputField, Spinner } from "@/shared/components";
import { useCreateGroupConversation } from "../../hooks";
import {
  groupMemberMaxCount,
  groupNameMaxLength,
} from "../../lib/conversations";
import { GroupMemberPicker } from "./group-member-picker";

export function CreateGroupDialog() {
  const { data: me } = useMe();
  const createGroup = useCreateGroupConversation();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<UserSearchResult[]>([]);
  const [nameError, setNameError] = useState<string | undefined>();
  const [memberError, setMemberError] = useState<string | undefined>();
  const isPending = createGroup.isPending;

  function clearFields() {
    setName("");
    setSelected([]);
    setNameError(undefined);
    setMemberError(undefined);
    setSession((current) => current + 1);
  }

  function handleOpenChange(next: boolean) {
    if (!next && isPending) {
      return;
    }

    setOpen(next);
    if (!next) {
      clearFields();
      createGroup.reset();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) {
      return;
    }

    const trimmedName = name.trim();
    const memberIds = [
      ...new Set(
        selected
          .map((user) => user.id)
          .filter((id) => id.length > 0 && id !== me?.id),
      ),
    ];
    const nextNameError =
      trimmedName.length < 1 || trimmedName.length > groupNameMaxLength
        ? `Group name must be between 1 and ${groupNameMaxLength} characters.`
        : undefined;
    const nextMemberError =
      memberIds.length < 1
        ? "Choose at least one other member."
        : memberIds.length > groupMemberMaxCount
          ? `Choose between 1 and ${groupMemberMaxCount} members.`
          : undefined;

    setNameError(nextNameError);
    setMemberError(nextMemberError);
    if (nextNameError || nextMemberError) {
      return;
    }

    createGroup.mutate(
      { name: trimmedName, memberIds },
      {
        onSuccess: () => {
          setOpen(false);
          clearFields();
        },
        onError: (error) => {
          const fields = readFieldErrors(error);
          const nextServerNameError = fields.name;
          const nextServerMemberError = Object.entries(fields).find(([field]) =>
            field.startsWith("memberIds"),
          )?.[1];

          if (nextServerNameError) {
            setNameError(nextServerNameError);
          }
          if (nextServerMemberError) {
            setMemberError(nextServerMemberError);
          }
          if (!nextServerNameError && !nextServerMemberError) {
            toast.error(getErrorMessage(error));
          }
        },
      },
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full text-muted-foreground hover:text-foreground"
        aria-label="Create group"
        title="Create group"
        onClick={() => setOpen(true)}
      >
        <UserPlus aria-hidden="true" />
      </Button>
      <Dialog.Root open={open} onOpenChange={handleOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-[#17121f]/40 motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex max-h-[min(40rem,calc(100%-2rem))] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-surface text-foreground shadow-xl outline-none motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0">
            <form
              noValidate
              className="flex min-h-0 flex-1 flex-col"
              aria-busy={isPending}
              onSubmit={handleSubmit}
              onKeyDown={(event) => {
                const target = event.target;
                if (
                  event.key === "Enter" &&
                  target instanceof HTMLInputElement &&
                  target.type === "search"
                ) {
                  event.preventDefault();
                }
              }}
            >
              <div className="flex items-center justify-between px-3 pt-3">
                <Dialog.Title className="px-1 font-heading text-base font-semibold">
                  New group
                </Dialog.Title>
                <Dialog.Close
                  aria-label="Close new group"
                  disabled={isPending}
                  className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
                >
                  <X aria-hidden="true" className="size-4" />
                </Dialog.Close>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
                <InputField
                  label="Group name"
                  name="name"
                  required
                  maxLength={groupNameMaxLength}
                  value={name}
                  placeholder="Frontend Team"
                  autoComplete="off"
                  disabled={isPending}
                  error={nameError}
                  helperText={`${name.length}/${groupNameMaxLength}`}
                  onValueChange={(value) => {
                    setName(value);
                    setNameError(undefined);
                  }}
                />
                <GroupMemberPicker
                  key={session}
                  selected={selected}
                  disabled={isPending}
                  hint="You are added automatically. Choose at least one other person."
                  onSelectedChange={(members) => {
                    setSelected(members);
                    setMemberError(undefined);
                  }}
                />
                {memberError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {memberError}
                  </p>
                ) : null}
              </div>
              <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => handleOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  aria-busy={isPending}
                >
                  {isPending ? <Spinner size="sm" label="" /> : null}
                  Create group
                </Button>
              </div>
              <Dialog.Description className="sr-only">
                Name the group and choose at least one other member. You are
                added automatically.
              </Dialog.Description>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
