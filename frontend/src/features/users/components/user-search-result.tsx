import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Button } from "@/shared/components";
import type { UserSearchResult } from "../types";
import { formatJoinedDate } from "./format-joined-date";
import { UserInfoView } from "./user-info-view";
import { UserProfileModal } from "./user-profile-modal";

type UserSearchResultItemProps = {
  user: UserSearchResult;
  onSelectUser?: (user: UserSearchResult) => void;
  disabled?: boolean;
  isSelecting?: boolean;
};

export function UserSearchResultItem({
  user,
  onSelectUser,
  disabled = false,
  isSelecting = false,
}: UserSearchResultItemProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const letters = initials(user.username) || "?";

  return (
    <li className="mt-1.5 first:mt-0">
      <div
        className={cn(
          "flex min-h-[4.25rem] w-full items-center gap-3 rounded-xl bg-secondary/45 px-3 py-2 text-left motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)] hover:bg-secondary/70",
          isSelecting && "opacity-70",
        )}
      >
        {onSelectUser ? (
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-not-allowed"
            aria-label={`Start conversation with ${user.username}`}
            disabled={disabled}
            aria-busy={isSelecting}
            onClick={() => onSelectUser(user)}
          >
            <Avatar
              aria-hidden="true"
              alt={user.username}
              avatarUrl={user.avatarUrl}
              fallback={letters}
              size="lg"
            />
            <UserSearchResultText user={user} />
          </button>
        ) : (
          <>
            <button
              type="button"
              className="shrink-0 rounded-full"
              aria-label={`View profile photo for ${user.username}`}
              onClick={() => setProfileOpen(true)}
            >
              <Avatar
                aria-hidden="true"
                alt={user.username}
                avatarUrl={user.avatarUrl}
                fallback={letters}
                size="lg"
              />
            </button>
            <UserSearchResultText user={user} />
          </>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="rounded-full text-muted-foreground hover:text-foreground"
          aria-label={`View info for ${user.username}`}
          onClick={() => setInfoOpen(true)}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </div>
      <UserInfoView user={user} open={infoOpen} onOpenChange={setInfoOpen} />
      <UserProfileModal
        user={user}
        open={profileOpen}
        onOpenChange={setProfileOpen}
      />
    </li>
  );
}

function UserSearchResultText({ user }: { user: UserSearchResult }) {
  const joined = formatJoinedDate(user.createdAt);

  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold text-foreground">
        {user.username}
      </span>
      <time
        dateTime={joined.dateTime}
        title={joined.title}
        className="mt-0.5 block truncate text-xs text-muted-foreground"
      >
        {joined.label}
      </time>
    </span>
  );
}
