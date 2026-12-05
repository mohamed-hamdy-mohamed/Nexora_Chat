import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Button, Spinner } from "@/shared/components";

type DestructiveAction = "leave" | "delete";

type GroupDangerZoneProps = {
  groupName: string;
  canLeave: boolean;
  canDelete: boolean;
  deleteForEveryone?: boolean;
  pendingAction: DestructiveAction | null;
  onLeave?: () => void;
  onDelete: () => void;
};

export function GroupDangerZone({
  groupName,
  canLeave,
  canDelete,
  deleteForEveryone = true,
  pendingAction,
  onLeave,
  onDelete,
}: GroupDangerZoneProps) {
  const [confirmAction, setConfirmAction] = useState<DestructiveAction | null>(
    null,
  );
  const isPending = pendingAction !== null;

  function confirm() {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === "leave") onLeave?.();
    if (action === "delete") onDelete();
  }

  return (
    <>
      <footer className="flex flex-col gap-2 border-t border-border bg-surface px-4 py-4">
        {canLeave ? (
          <Button
            type="button"
            variant="outline"
            className="border-destructive text-destructive hover:bg-destructive/10"
            disabled={isPending}
            aria-busy={pendingAction === "leave"}
            onClick={() => setConfirmAction("leave")}
          >
            {pendingAction === "leave" ? <Spinner size="sm" label="" /> : null}
            Leave group
          </Button>
        ) : null}
        {canDelete ? (
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            aria-busy={pendingAction === "delete"}
            onClick={() => setConfirmAction("delete")}
          >
            {pendingAction === "delete" ? (
              <Spinner size="sm" label="" />
            ) : null}
            Delete group
          </Button>
        ) : null}
      </footer>
      <Dialog.Root
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[calc(var(--z-modal)+1)] bg-foreground/35" />
          <Dialog.Popup
            role="alertdialog"
            className="fixed left-1/2 top-1/2 z-[calc(var(--z-modal)+1)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition motion-safe:duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            <Dialog.Title className="font-heading text-base font-semibold">
              {confirmAction === "leave" ? "Leave group?" : `Delete ${groupName}?`}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              {confirmAction === "leave"
                ? `Leave ${groupName}? You will lose access to this group.`
                : deleteForEveryone
                  ? `Delete ${groupName} for everyone? This cannot be undone.`
                  : `Delete ${groupName}? This removes the group from your chats.`}
            </Dialog.Description>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={confirm}
              >
                {confirmAction === "leave" ? "Leave group" : "Delete group"}
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
