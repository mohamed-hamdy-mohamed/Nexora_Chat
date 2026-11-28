import { useEffect, useRef } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { getErrorMessage } from "@/lib/api-error";
import { conversationTitle, memberCountLabel } from "../../lib/conversations";
import { useConversation } from "../../hooks";
import type { ConversationMember } from "../../types";
import { ConversationListStatus } from "../conversation-list-status";
import { GroupAvatar } from "./group-avatar";
import { GroupMemberList } from "./group-member-list";

type GroupInfoViewProps = {
  conversationId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function GroupInfoView({
  conversationId,
  name,
  open,
  onOpenChange,
}: GroupInfoViewProps) {
  const conversationQuery = useConversation(conversationId);
  const conversation = conversationQuery.data;
  const title =
    conversation?.type === "group" ? conversationTitle(conversation) : name;
  const members =
    conversation?.type === "group" ? conversation.members : undefined;
  const membersLoaded = Array.isArray(members);
  const requestedWhileOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      requestedWhileOpen.current = false;
      return;
    }
    if (
      membersLoaded ||
      conversationQuery.isPending ||
      conversationQuery.isFetching ||
      requestedWhileOpen.current
    ) {
      return;
    }

    requestedWhileOpen.current = true;
    void conversationQuery.refetch();
  }, [
    conversationQuery.isFetching,
    conversationQuery.isPending,
    conversationQuery.refetch,
    membersLoaded,
    open,
  ]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-[#17121f]/40 motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex max-h-[min(36rem,calc(100%-2rem))] w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-surface text-foreground shadow-xl outline-none motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0">
          <div className="flex items-center justify-between px-3 pt-3">
            <p className="px-1 text-xs font-medium tracking-wide text-primary">
              Group info
            </p>
            <Dialog.Close
              aria-label={`Close info for ${title}`}
              className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </div>
          <div className="flex flex-col items-center bg-secondary/45 px-5 pt-3 pb-5">
            <GroupAvatar
              size="xl"
              className="size-20 border-transparent bg-primary text-2xl text-primary-foreground"
            />
            <Dialog.Title className="mt-3 max-w-full truncate font-heading text-lg font-semibold">
              {title}
            </Dialog.Title>
            <p className="mt-1 text-sm text-muted-foreground">
              {members ? memberCountLabel(members.length) : "Group"}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <GroupMemberSection
              members={membersLoaded ? members : undefined}
              isLoading={
                !membersLoaded &&
                (conversationQuery.isPending || conversationQuery.isFetching)
              }
              isError={conversationQuery.isError && !membersLoaded}
              errorMessage={getErrorMessage(conversationQuery.error)}
              isFetching={conversationQuery.isFetching}
              onRetry={() => {
                void conversationQuery.refetch();
              }}
            />
          </div>
          <Dialog.Description className="sr-only">
            Members of {title}.
          </Dialog.Description>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function GroupMemberSection({
  members,
  isLoading,
  isError,
  errorMessage,
  isFetching,
  onRetry,
}: {
  members?: readonly ConversationMember[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  isFetching: boolean;
  onRetry: () => void;
}) {
  if (isError) {
    return (
      <ConversationListStatus
        title="Couldn't load members"
        message={errorMessage}
        isRetrying={isFetching}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return (
      <p
        role="status"
        className="px-4 py-8 text-center text-sm text-muted-foreground"
      >
        Loading members.
      </p>
    );
  }

  if (!members || members.length === 0) {
    return (
      <p
        role="status"
        className="px-4 py-8 text-center text-sm text-muted-foreground"
      >
        No members to show.
      </p>
    );
  }

  return <GroupMemberList members={members} />;
}
