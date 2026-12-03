import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Badge } from "@/shared/components";
import type { ConversationMember } from "../types";

type GroupMemberListProps = {
  members: readonly ConversationMember[];
};

export function GroupMemberList({ members }: GroupMemberListProps) {
  return (
    <ul aria-label="Group members" className="flex flex-col">
      {members.map((member) => {
        const status = member.isOnline ? "online" : "offline";
        const role = member.role === "admin" ? "Admin" : "Member";

        return (
          <li
            key={member.id}
            className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0"
          >
            <span className="relative inline-flex shrink-0">
              <Avatar
                aria-hidden="true"
                alt=""
                fallback={initials(member.username) || "?"}
                size="md"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute bottom-0 right-0 size-3 rounded-full border-2 border-background",
                  member.isOnline ? "bg-status-online" : "bg-status-offline",
                )}
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">
                {member.username}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground capitalize">
                {status}
              </span>
            </span>
            <Badge variant={member.role === "admin" ? "primary" : "secondary"}>
              {role}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}
