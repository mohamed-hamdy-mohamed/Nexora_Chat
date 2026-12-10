import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { MouseEvent } from "react";
import { initials } from "@/lib/initials";
import { Avatar } from "@/shared/components";
import type { UserSearchResult } from "../types";

type UserProfileModalProps = {
  user: Pick<UserSearchResult, "username"> &
    Partial<Pick<UserSearchResult, "avatarUrl">>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserProfileModal({
  user,
  open,
  onOpenChange,
}: UserProfileModalProps) {
  const letters = initials(user.username) || "?";

  function closeFromBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          forceRender
          className="fixed inset-0 z-[calc(var(--z-modal)+1)] bg-background motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0"
        />
        <Dialog.Popup
          className="fixed inset-0 z-[calc(var(--z-modal)+1)] flex items-center justify-center bg-transparent outline-none motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0"
          onClick={closeFromBackdrop}
        >
          <div className="absolute inset-x-0 top-0 flex items-center gap-3 bg-background px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-foreground">
            <Dialog.Title className="min-w-0 flex-1 truncate px-1 font-heading text-base font-semibold">
              {user.username}
            </Dialog.Title>
            <Dialog.Close
              aria-label={`Close profile photo for ${user.username}`}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-hover"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <Avatar
            aria-hidden="true"
            alt={user.username}
            avatarUrl={user.avatarUrl}
            fallback={letters}
            size="xl"
            imageSize={768}
            className="size-56 border-white/20 bg-secondary text-5xl text-secondary-foreground shadow-2xl sm:size-64"
          />
          <Dialog.Description className="sr-only">
            Profile photo for {user.username}
          </Dialog.Description>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
