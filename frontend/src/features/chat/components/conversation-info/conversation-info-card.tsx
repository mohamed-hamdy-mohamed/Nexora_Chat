import { useState } from "react";
import { UserInfoView } from "@/features/users";
import { initials } from "@/lib/initials";
import { Avatar } from "@/shared/components";
import { conversationTitle } from "../../lib/conversations";
import type { ConversationListItem } from "../../types";
import { GroupAvatar, GroupInfoView } from "../group";

type ConversationInfoCardProps = {
  conversation: ConversationListItem;
};

export function ConversationInfoCard({
  conversation,
}: ConversationInfoCardProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const anotherUser = conversation.anotherUser;
  const title = conversationTitle(conversation);
  const isGroup = conversation.type === "group";

  if (!isGroup && !anotherUser) return null;

  return (
    <>
      <button
        type="button"
        className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-sidebar-border bg-secondary/35 p-3 text-left hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={`View conversation info for ${title}`}
        onClick={() => setInfoOpen(true)}
      >
        {isGroup ? (
          <GroupAvatar size="md" />
        ) : (
          <Avatar
            aria-hidden="true"
            alt=""
            fallback={initials(title) || "?"}
            size="md"
          />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] font-medium uppercase tracking-wide text-muted-foreground">
            Conversation info
          </span>
          <span className="mt-0.5 block truncate text-sm font-semibold text-foreground">
            {title}
          </span>
        </span>
      </button>
      {isGroup ? (
        <GroupInfoView
          conversationId={conversation.id}
          name={title}
          open={infoOpen}
          onOpenChange={setInfoOpen}
        />
      ) : anotherUser ? (
        <UserInfoView
          user={anotherUser}
          open={infoOpen}
          onOpenChange={setInfoOpen}
        />
      ) : null}
    </>
  );
}
