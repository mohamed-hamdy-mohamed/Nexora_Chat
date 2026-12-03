import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Pencil } from "lucide-react";
import { initials } from "@/lib/initials";
import { Avatar, Button, InputField, Spinner } from "@/shared/components";
import { groupNameMaxLength } from "../../lib/conversations";

type GroupInfoHeaderProps = {
  name: string;
  memberCount: number;
  onlineCount: number;
  canEdit: boolean;
  isSaving: boolean;
  onSave: (name: string) => void;
};

export function GroupInfoHeader({
  name,
  memberCount,
  onlineCount,
  canEdit,
  isSaving,
  onSave,
}: GroupInfoHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [error, setError] = useState<string>();

  function cancelEdit() {
    setDraftName(name);
    setError(undefined);
    setEditing(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = draftName.trim();
    if (trimmedName.length < 1 || trimmedName.length > groupNameMaxLength) {
      setError(
        `Group name must be between 1 and ${groupNameMaxLength} characters.`,
      );
      return;
    }
    onSave(trimmedName);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelEdit();
    }
  }

  return (
    <header className="flex flex-col items-center gap-3 border-b border-border bg-secondary/40 px-5 py-6 text-center">
      <Avatar
        aria-hidden="true"
        alt=""
        fallback={initials(name) || "G"}
        size="xl"
        className="size-20 bg-primary text-2xl text-primary-foreground"
      />
      {editing ? (
        <form className="flex w-full flex-col gap-2" onSubmit={submit}>
          <InputField
            label="Group name"
            value={draftName}
            maxLength={groupNameMaxLength}
            autoComplete="off"
            disabled={isSaving}
            error={error}
            onKeyDown={handleKeyDown}
            onValueChange={(value) => {
              setDraftName(value);
              setError(undefined);
            }}
          />
          <div className="flex justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSaving}
              onClick={cancelEdit}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving ? <Spinner size="sm" label="" /> : null}
              Save
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex max-w-full items-center gap-1">
          <h1 className="max-w-full truncate font-heading text-lg font-semibold">
            {name}
          </h1>
          {canEdit ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit group name ${name}`}
              title="Edit group name"
              onClick={() => {
                setDraftName(name);
                setEditing(true);
              }}
            >
              <Pencil aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        {memberCount} {memberCount === 1 ? "member" : "members"} · {onlineCount}{" "}
        online
      </p>
    </header>
  );
}
