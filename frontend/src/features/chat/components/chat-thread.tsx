import { conversationTitle } from "../lib/conversations";
import type { ChatMessage, ConversationListItem } from "../types";
import { ChatHeader } from "./chat-header";
import { MessageComposer } from "./message-composer";
import { MessageList } from "./message-list";

type ChatThreadProps = {
  conversation: ConversationListItem;
  messages: readonly ChatMessage[];
  isMessagesPending?: boolean;
  messagesError?: string;
  isRetryingMessages?: boolean;
  onRetryMessages?: () => void;
  hasMoreMessages?: boolean;
  isLoadingMoreMessages?: boolean;
  onLoadMoreMessages?: () => void;
  onSendMessage: (text: string) => Promise<unknown>;
  onSendAudio: (blob: Blob, durationSec: number) => Promise<unknown>;
  onSendImage: (file: File, caption: string) => Promise<unknown>;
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
      <ChatHeader conversation={conversation} />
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
      />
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
    </section>
  );
}
