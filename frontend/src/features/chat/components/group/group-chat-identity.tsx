import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/components";
import { memberCountLabel } from "../../lib/conversations";

import { ConversationMenuButton } from "../conversation-actions";
import { GroupAvatar } from "./group-avatar";
import { GroupInfoView } from "../group-info";

type GroupChatIdentityProps = {
  conversationId: string;
  title: string;
  memberCount?: number;
  typingLabel: string | null;
  avatarUrl?: string | null;
  allowChatActions?: boolean;
};

export function GroupChatIdentity({
  conversationId,
  title,
  memberCount,
  typingLabel,
  avatarUrl,
  allowChatActions = true,
}: GroupChatIdentityProps) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="shrink-0 rounded-full"
        aria-label={`View info for ${title}`}
        onClick={() => setInfoOpen(true)}
      >
        <GroupAvatar
          size="md"
          className="border-white/40"
          avatarUrl={avatarUrl}
          alt={title}
        />
      </button>
      <h1 className="flex min-w-0 flex-1 flex-col items-start font-heading text-sm font-semibold text-header-foreground">
        <button
          type="button"
          className="block w-full min-w-0 truncate text-left leading-5 hover:opacity-80"
          onClick={() => setInfoOpen(true)}
        >
          {title}
        </button>
        {typingLabel ? (
          <span
            role="status"
            className="flex h-4 w-full min-w-0 items-center gap-1.5 text-left text-xs font-normal leading-4 text-header-foreground/70"
          >
            <span className="min-w-0 truncate">{typingLabel}</span>
          </span>
        ) : memberCount != null ? (
          <span className="block h-4 w-full min-w-0 truncate text-left text-xs font-normal leading-4 text-header-foreground/70">
            {memberCountLabel(memberCount)}
          </span>
        ) : (
          <span aria-hidden="true" className="h-4 shrink-0" />
        )}
      </h1>
      <GroupInfoView
        conversationId={conversationId}
        name={title}
        open={infoOpen}
        onOpenChange={setInfoOpen}
      />
      {allowChatActions ? (
        <ConversationMenuButton conversationId={conversationId} title={title} />
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 rounded-full text-header-foreground hover:bg-white/15"
          aria-label={`More options for ${title}`}
          onClick={() => setInfoOpen(true)}
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      )}
    </>
  );
}
