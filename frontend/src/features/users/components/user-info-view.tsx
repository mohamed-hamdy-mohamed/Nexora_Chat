import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { initials } from "@/lib/initials";
import { Avatar } from "@/shared/components";
import type { UserSearchResult } from "../types";
import { formatJoinedDate } from "./format-joined-date";
import { UserProfileModal } from "./user-profile-modal";

type UserInfoViewProps = {
  user: Pick<UserSearchResult, "username"> &
    Partial<Pick<UserSearchResult, "createdAt" | "avatarUrl">>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserInfoView({ user, open, onOpenChange }: UserInfoViewProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const letters = initials(user.username) || "?";
  const joined = formatJoinedDate(user.createdAt ?? "");

  function handleOpenChange(next: boolean) {
    if (!next) {
      setProfileOpen(false);
    }
    onOpenChange(next);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-overlay motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-[var(--z-modal)] w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl bg-surface text-foreground shadow-xl outline-none motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0">
          <div className="flex items-center justify-between px-3 pt-3">
            <p className="px-1 text-xs font-medium tracking-wide text-primary">
              Info
            </p>
            <Dialog.Close
              aria-label={`Close info for ${user.username}`}
              className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </div>
          <div className="flex flex-col items-center bg-secondary/45 px-5 pt-3 pb-5">
            <button
              type="button"
              className="rounded-full"
              aria-label={`View profile photo for ${user.username}`}
              onClick={() => setProfileOpen(true)}
            >
              <Avatar
                aria-hidden="true"
                alt={user.username}
                avatarUrl={user.avatarUrl}
                fallback={letters}
                size="xl"
                className="size-20 border-transparent bg-primary text-2xl text-primary-foreground"
              />
            </button>
            <Dialog.Title className="mt-3 max-w-full truncate font-heading text-lg font-semibold">
              {user.username}
            </Dialog.Title>
            <time
              dateTime={joined.dateTime}
              title={joined.title}
              className="mt-1 text-sm text-muted-foreground"
            >
              {joined.label}
            </time>
          </div>
          <section aria-label="Bio" className="px-4 py-4">
            <h3 className="text-xs font-medium tracking-wide text-primary">
              Bio
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground">No bio</p>
          </section>
          <Dialog.Description className="sr-only">
            {joined.label}. No bio.
          </Dialog.Description>
        </Dialog.Popup>
      </Dialog.Portal>
      <UserProfileModal
        user={user}
        open={profileOpen}
        onOpenChange={setProfileOpen}
      />
    </Dialog.Root>
  );
}
