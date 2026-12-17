import { Dialog } from "@base-ui/react/dialog";
import { Button, Spinner } from "@/shared/components";
import type { MessageDeleteScope } from "./hooks/use-message-mutations";

type DeleteMessageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canDeleteForEveryone: boolean;
  pendingScope: MessageDeleteScope | null;
  onDelete: (scope: MessageDeleteScope) => void;
};

export function DeleteMessageDialog({
  open,
  onOpenChange,
  canDeleteForEveryone,
  pendingScope,
  onDelete,
}: DeleteMessageDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && pendingScope) return;
        onOpenChange(nextOpen);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-foreground/35" />
        <Dialog.Popup
          role="alertdialog"
          className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition motion-safe:duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
        >
          <Dialog.Title className="font-heading text-base font-semibold">
            Delete message?
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            {canDeleteForEveryone
              ? "Delete for me only affects you. Delete for everyone removes it for the whole chat."
              : "This only affects you."}
          </Dialog.Description>
          <div className="flex flex-col gap-2">
            {canDeleteForEveryone ? (
              <Button
                type="button"
                variant="destructive"
                disabled={pendingScope !== null}
                aria-busy={pendingScope === "everyone"}
                onClick={() => {
                  onDelete("everyone");
                }}
              >
                {pendingScope === "everyone" ? (
                  <Spinner size="sm" label="" />
                ) : null}
                Delete for everyone
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              className="border-destructive text-destructive hover:bg-destructive/10"
              disabled={pendingScope !== null}
              aria-busy={pendingScope === "me"}
              onClick={() => {
                onDelete("me");
              }}
            >
              {pendingScope === "me" ? <Spinner size="sm" label="" /> : null}
              Delete for me
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={pendingScope !== null}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
