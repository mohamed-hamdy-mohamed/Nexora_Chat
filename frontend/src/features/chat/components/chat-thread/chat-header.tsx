import { useState } from "react";
import { ArrowLeft, Copy, Forward, Reply, Trash2, X } from "lucide-react";
import { Link } from "react-router";
import { CallHeaderButtons } from "@/features/calls/components/call-header-buttons";
import { UserInfoView } from "@/features/users";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Avatar, Button } from "@/shared/components";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { conversationTitle } from "../../lib/conversations";
import { chatPaths } from "../../paths";
import type { ConversationListItem } from "../../types";
import { useGroupTypingLabel, useIsTyping } from "../../hooks";
import {
  ConversationMenuButton,
  isFormerGroupMember,
} from "../conversation-actions";
import { GroupChatIdentity } from "../group";

export type ChatSelectionBar = {
  count: number;
  showReply: boolean;
  showCopy: boolean;
  showForward: boolean;
  showDelete: boolean;
  onClose: () => void;
  onReply: () => void;
  onCopy: () => void;
  onForward: () => void;
  onDelete: () => void;
};

type ChatHeaderProps = {
  conversation: ConversationListItem;
  selection?: ChatSelectionBar | null;
};

export function ChatHeader({ conversation, selection = null }: ChatHeaderProps) {
  const title = conversationTitle(conversation);
  const [infoOpen, setInfoOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 48rem)");
  const anotherUser = conversation.anotherUser;
  const anotherUserIsTyping = useIsTyping(conversation.id, anotherUser?.id);
  const groupTypingLabel = useGroupTypingLabel(
    conversation.id,
    conversation.type === "group" ? conversation.members : undefined,
  );
  const formerMember = isFormerGroupMember(conversation);

  if (selection) {
    return (
      <header
        data-slot="chat-header"
        className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-header-surface px-2 pt-[env(safe-area-inset-top)] sm:gap-3 sm:px-4"
      >
        <div className="flex min-h-14 w-full items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-header-foreground hover:bg-white/10"
            aria-label="Cancel selection"
            onClick={selection.onClose}
          >
            <X aria-hidden="true" />
          </Button>
          <p className="min-w-0 flex-1 truncate font-heading text-sm font-semibold text-header-foreground">
            {selection.count} selected
          </p>
          {selection.showReply ? (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-header-foreground hover:bg-white/10"
              aria-label="Reply"
              title="Reply"
              onClick={selection.onReply}
            >
              <Reply aria-hidden="true" />
            </Button>
          ) : null}
          {selection.showCopy ? (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-header-foreground hover:bg-white/10"
              aria-label="Copy"
              title="Copy"
              onClick={selection.onCopy}
            >
              <Copy aria-hidden="true" />
            </Button>
          ) : null}
          {selection.showForward ? (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-header-foreground hover:bg-white/10"
              aria-label="Forward"
              title="Forward"
              onClick={selection.onForward}
            >
              <Forward aria-hidden="true" />
            </Button>
          ) : null}
          {selection.showDelete ? (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-header-foreground hover:bg-white/10"
              aria-label="Delete"
              title="Delete"
              onClick={selection.onDelete}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </header>
    );
  }

  return (
    <header
      data-slot="chat-header"
      className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-header-surface px-2 pt-[env(safe-area-inset-top)] sm:gap-3 sm:px-4"
    >
      <div className="flex min-h-14 w-full items-center gap-2 sm:gap-3">
        {!isDesktop ? (
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            className="shrink-0 text-header-foreground hover:bg-white/10"
            aria-label="Back to conversations"
            render={<Link to={chatPaths.home} />}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
        ) : null}
        {conversation.type === "group" ? (
          <GroupChatIdentity
            conversationId={conversation.id}
            title={title}
            memberCount={conversation.members?.length}
            typingLabel={groupTypingLabel}
            avatarUrl={conversation.avatarUrl}
            allowChatActions={!formerMember}
          />
        ) : anotherUser ? (
          <>
            <span className="relative inline-flex shrink-0">
              <button
                type="button"
                className="rounded-full"
                aria-label={`View info for ${title}`}
                onClick={() => setInfoOpen(true)}
              >
                <Avatar
                  aria-hidden="true"
                  alt={title}
                  avatarUrl={anotherUser.avatarUrl}
                  fallback={initials(title) || "?"}
                  size="md"
                  className="border-white/40"
                />
              </button>
              <span
                role="img"
                aria-label={`${title} is ${anotherUser.isOnline ? "online" : "offline"}`}
                className={cn(
                  "absolute bottom-0 right-0 size-3 rounded-full border-2 border-background",
                  anotherUser.isOnline
                    ? "bg-status-online"
                    : "bg-status-offline",
                )}
              />
            </span>
            <h1 className="flex min-w-0 flex-1 flex-col items-start font-heading text-sm font-semibold text-header-foreground">
              <button
                type="button"
                className="block w-full min-w-0 truncate text-left leading-5 hover:opacity-80"
                onClick={() => setInfoOpen(true)}
              >
                {title}
              </button>
              {anotherUserIsTyping ? (
                <span
                  role="status"
                  className="flex h-4 shrink-0 items-center gap-1.5 text-xs font-normal leading-4 text-header-foreground/70"
                >
                  <span>typing...</span>
                </span>
              ) : (
                <span aria-hidden="true" className="h-4 shrink-0" />
              )}
            </h1>
            <UserInfoView
              user={anotherUser}
              open={infoOpen}
              onOpenChange={setInfoOpen}
            />
            <CallHeaderButtons
              conversationId={conversation.id}
              peer={{
                id: anotherUser.id,
                username: anotherUser.username,
                avatarUrl: anotherUser.avatarUrl,
              }}
              online={anotherUser.isOnline}
              readOnly={
                conversation.membershipStatus === "left" ||
                conversation.membershipStatus === "removed"
              }
            />
            <ConversationMenuButton
              conversationId={conversation.id}
              title={title}
            />
          </>
        ) : (
          <>
            <Avatar
              aria-hidden="true"
              alt={title}
              fallback={initials(title) || "?"}
              size="md"
              className="border-white/10"
            />
            <h1 className="min-w-0 flex-1 truncate font-heading text-sm font-semibold text-header-foreground">
              {title}
            </h1>
            <ConversationMenuButton
              conversationId={conversation.id}
              title={title}
            />
          </>
        )}
      </div>
    </header>
  );
}
