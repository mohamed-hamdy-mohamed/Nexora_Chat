import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import toast from "react-hot-toast";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { useLogoutAll } from "@/features/auth/hooks/use-logout";
import { readAxiosError } from "@/lib/api-error";
import { Button, Separator, Spinner } from "@/shared/components";

const fallbackMessage = "Something went wrong.";
const networkMessage =
  "Unable to reach Nexora. Check your connection and try again.";

export function SecuritySection() {
  const logoutAll = useLogoutAll();
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function onLogoutAll() {
    try {
      await logoutAll.mutateAsync();
    } catch (error) {
      toast.error(
        readAxiosError(error).type === "network"
          ? networkMessage
          : fallbackMessage,
      );
    }
  }

  return (
    <section
      aria-labelledby="security-settings"
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <h2
        id="security-settings"
        className="font-heading text-base font-semibold"
      >
        Security
      </h2>
      <div className="mt-4">
        <ChangePasswordForm />
      </div>
      <Separator className="mt-4" />
      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-medium">Log out of all devices</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Signs you out everywhere, including this device.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full border-destructive text-destructive hover:bg-destructive/10 md:w-auto"
          disabled={logoutAll.isPending}
          onClick={() => setConfirmOpen(true)}
        >
          Log out of all devices
        </Button>
      </div>
      <LogoutButton className="mt-4 w-full justify-start px-3 md:hidden" />
      <Dialog.Root
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open && logoutAll.isPending) return;
          setConfirmOpen(open);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-foreground/35" />
          <Dialog.Popup
            role="alertdialog"
            className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition motion-safe:duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            <Dialog.Title className="font-heading text-base font-semibold">
              Log out of all devices?
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              Signs you out everywhere, including this device.
            </Dialog.Description>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={logoutAll.isPending}
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={logoutAll.isPending}
                aria-busy={logoutAll.isPending}
                onClick={() => {
                  void onLogoutAll();
                }}
              >
                {logoutAll.isPending ? <Spinner size="sm" label="" /> : null}
                Log out everywhere
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
