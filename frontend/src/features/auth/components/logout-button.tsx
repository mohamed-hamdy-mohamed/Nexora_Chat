import toast from "react-hot-toast";
import { readAxiosError } from "@/lib/api-error";
import { Button } from "@/shared/components";
import { useLogout } from "../hooks";
import { LogOut } from "lucide-react";

const fallbackMessage = "Something went wrong.";
const networkMessage =
  "Unable to reach Nexora. Check your connection and try again.";

type LogoutButtonProps = {
  className?: string;
  compact?: boolean;
};

export function LogoutButton({
  className,
  compact = false,
}: LogoutButtonProps) {
  const logout = useLogout();

  async function onLogout() {
    try {
      await logout.mutateAsync();
    } catch (error) {
      toast.error(
        readAxiosError(error).type === "network"
          ? networkMessage
          : fallbackMessage,
      );
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      disabled={logout.isPending}
      aria-busy={logout.isPending}
      aria-label={logout.isPending ? "Logging out" : "Log out"}
      title={compact ? "Log out" : undefined}
      onClick={() => {
        void onLogout();
      }}
    >
      <LogOut />
      <span className={compact ? "sr-only" : undefined}>
        {logout.isPending ? "Logging out…" : "Log out"}
      </span>
    </Button>
  );
}
