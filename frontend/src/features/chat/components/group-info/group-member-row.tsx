import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ShieldMinus, ShieldPlus, UserMinus } from "lucide-react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Badge, Button, Spinner } from "@/shared/components";
import type { ConversationMember } from "../../types";

export type GroupMemberAction = "promote" | "demote" | "remove";

export type GroupMemberRowActions = {
  currentUserId?: string;
  adminCount: number;
  disabled: boolean;
  pendingAction: string | null;
  onAction?: (member: ConversationMember, action: GroupMemberAction) => void;
};

type GroupMemberRowProps = {
  member: ConversationMember;
  groupName: string;
  actions: GroupMemberRowActions;
};

export function GroupMemberRow({
  member,
  groupName,
  actions,
}: GroupMemberRowProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const isYou = member.id === actions.currentUserId;
  const canManage = Boolean(actions.onAction) && !member.isOwner && !isYou;
  const canDemote = actions.adminCount > 1;
  const canChangeRole = canManage && (member.role === "member" || canDemote);
  const canRemove = canManage && !member.isOwner;
  const nextRoleAction = member.role === "admin" ? "demote" : "promote";

  function runAction(action: GroupMemberAction) {
    setConfirmRemove(false);
    actions.onAction?.(member, action);
  }

  return (
    <>
      <li className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0">
        <span className="relative inline-flex shrink-0">
          <Avatar
            aria-hidden="true"
            alt={member.username}
            avatarUrl={member.avatarUrl}
            fallback={initials(member.username) || "?"}
            size="md"
          />
          <span
            role="img"
            aria-label={member.isOnline ? "Online" : "Offline"}
            className={cn(
              "absolute bottom-0 right-0 size-3 rounded-full border-2 border-background",
              member.isOnline ? "bg-status-online" : "bg-status-offline",
            )}
          />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
          {member.username}
        </span>
        {isYou ? <Badge variant="muted">You</Badge> : null}
        {member.isOwner ? <Badge variant="outline">Owner</Badge> : null}
        {member.role === "admin" && !member.isOwner ? (
          <Badge variant="primary">Admin</Badge>
        ) : null}
        {canChangeRole || canRemove ? (
          <span className="flex shrink-0 items-center gap-1">
            {canChangeRole ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={
                  nextRoleAction === "promote"
                    ? `Make ${member.username} admin`
                    : `Remove admin role from ${member.username}`
                }
                title={
                  nextRoleAction === "promote" ? "Make admin" : "Remove admin"
                }
                disabled={actions.disabled}
                onClick={() => runAction(nextRoleAction)}
              >
                {actions.pendingAction === `${member.id}:${nextRoleAction}` ? (
                  <Spinner size="sm" label="" />
                ) : nextRoleAction === "promote" ? (
                  <ShieldPlus aria-hidden="true" />
                ) : (
                  <ShieldMinus aria-hidden="true" />
                )}
              </Button>
            ) : null}
            {canRemove ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${member.username} from ${groupName}`}
                title="Remove from group"
                disabled={actions.disabled}
                onClick={() => setConfirmRemove(true)}
              >
                {actions.pendingAction === `${member.id}:remove` ? (
                  <Spinner size="sm" label="" />
                ) : (
                  <UserMinus aria-hidden="true" />
                )}
              </Button>
            ) : null}
          </span>
        ) : null}
      </li>
      <Dialog.Root
        open={confirmRemove}
        onOpenChange={(open) => {
          if (!open) setConfirmRemove(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[calc(var(--z-modal)+1)] bg-foreground/35" />
          <Dialog.Popup
            role="alertdialog"
            className="fixed left-1/2 top-1/2 z-[calc(var(--z-modal)+1)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition motion-safe:duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            <Dialog.Title className="font-heading text-base font-semibold">
              Remove member?
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              Remove {member.username} from {groupName}? They will lose access
              to this group.
            </Dialog.Description>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmRemove(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => runAction("remove")}
              >
                Remove
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
