import { useEffect, useState } from "react";
import { conversationTitle } from "../../lib/conversations";
import type { ChatMessage, ConversationListItem } from "../../types";
import { ChatHeader, type ChatSelectionBar } from "./chat-header";
import { MessageComposer } from "../message-composer";
import { MessageList } from "../message-list";

type ChatThreadProps = {
  conversation: ConversationListItem;
  messages: readonly ChatMessage[];
  isMessagesPending?: boolean;
  messagesError?: string;
  isRetryingMessages?: boolean;
  onRetryMessages?: () => void;
  hasMoreMessages?: boolean;
  isLoadingMoreMessages?: boolean;
  onLoadMoreMessages?: () => Promise<{
    hasNextPage: boolean;
    ids: ReadonlySet<string>;
  }>;
  onSendMessage: (
    text: string,
    replyToId?: string,
    isCommand?: boolean,
  ) => Promise<unknown>;
  onSendAudio: (
    blob: Blob,
    durationSec: number,
    replyToId?: string,
  ) => Promise<unknown>;
  onSendImage: (
    file: File,
    caption: string,
    replyToId?: string,
  ) => Promise<unknown>;
  isSendingMessage?: boolean;
  sendMessageError?: string;
};

export function ChatThread({
  conversation,
  messages,
  isMessagesPending = false,
  messagesError,
  isRetryingMessages = false,
  onRetryMessages,
  hasMoreMessages = false,
  isLoadingMoreMessages = false,
  onLoadMoreMessages,
  onSendMessage,
  onSendAudio,
  onSendImage,
  isSendingMessage = false,
  sendMessageError,
}: ChatThreadProps) {
  const title = conversationTitle(conversation);
  const [selection, setSelection] = useState<ChatSelectionBar | null>(null);
  const formerMemberStatus =
    conversation.type === "group" &&
    (conversation.membershipStatus === "left" ||
      conversation.membershipStatus === "removed")
      ? conversation.membershipStatus
      : null;

  useEffect(() => {
    setSelection(null);
  }, [conversation.id]);

  return (
    <section
      data-slot="chat-thread"
      aria-label={
        conversation.type === "group"
          ? `${title} group conversation`
          : `Conversation with ${title}`
      }
      className="chat-wallpaper flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <ChatHeader conversation={conversation} selection={selection} />
      <MessageList
        conversation={conversation}
        messages={messages}
        isPending={isMessagesPending}
        errorMessage={messagesError}
        isRetrying={isRetryingMessages}
        onRetry={onRetryMessages}
        hasMore={hasMoreMessages}
        isLoadingMore={isLoadingMoreMessages}
        onLoadMore={onLoadMoreMessages}
        onSelectionChange={setSelection}
      />
      {formerMemberStatus ? (
        <FormerMemberNotice status={formerMemberStatus} />
      ) : (
        <MessageComposer
          key={conversation.id}
          conversationId={conversation.id}
          conversationName={title}
          onSend={onSendMessage}
          onSendAudio={onSendAudio}
          onSendImage={onSendImage}
          isSending={isSendingMessage}
          errorMessage={sendMessageError}
        />
      )}
    </section>
  );
}

function FormerMemberNotice({ status }: { status: "left" | "removed" }) {
  return (
    <div className="chat-wallpaper shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      <p
        role="status"
        className="rounded-xl border border-border bg-composer px-4 py-3 text-center text-sm text-muted-foreground"
      >
        {status === "left"
          ? "You can't send messages to this group because you left"
          : "You can't send messages to this group because you were removed"}
      </p>
    </div>
  );
}
