import toast from "react-hot-toast";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { useLogoutAll } from "@/features/auth/hooks/use-logout";
import { readAxiosError } from "@/lib/api-error";
import { Button } from "@/shared/components";

const fallbackMessage = "Something went wrong.";
const networkMessage =
  "Unable to reach Nexora. Check your connection and try again.";

export function SecuritySection() {
  const logoutAll = useLogoutAll();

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
      <div className="mt-4 flex flex-col gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full justify-start px-3"
          disabled={logoutAll.isPending}
          aria-busy={logoutAll.isPending}
          onClick={() => {
            void onLogoutAll();
          }}
        >
          {logoutAll.isPending
            ? "Logging out of all devices…"
            : "Log out of all devices"}
        </Button>
        <LogoutButton className="w-full justify-start px-3 md:hidden" />
      </div>
    </section>
  );
}
