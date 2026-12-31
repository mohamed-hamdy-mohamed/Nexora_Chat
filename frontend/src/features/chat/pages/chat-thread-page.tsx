import { ArrowLeft } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import { getErrorMessage, isNotFound } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";
import { ChatEmptyState, ChatThread } from "../components";
import {
  useConversation,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
} from "../hooks";
import { chatPaths } from "../paths";

export function ChatThreadPage() {
  const { conversationId } = useParams();
  const conversationQuery = useConversation(conversationId);
  const messagesQuery = useMessages(conversationId);
  const sendMessageMutation = useSendMessage(conversationId ?? "");
  const conversation = conversationQuery.data;

  useMarkConversationRead(conversation, messagesQuery.messages);

  if (!conversationId) {
    return <ChatEmptyState />;
  }

  if (isNotFound(conversationQuery.error)) {
    return <Navigate to={chatPaths.home} replace />;
  }

  if (conversationQuery.isPending) {
    return <ChatThreadStatus pending />;
  }

  if (conversationQuery.isError || !conversation) {
    return (
      <ChatThreadStatus
        message={getErrorMessage(conversationQuery.error)}
        isRetrying={conversationQuery.isFetching}
        onRetry={() => {
          void conversationQuery.refetch();
        }}
      />
    );
  }

  return (
    <ChatThread
      conversation={conversation}
      messages={messagesQuery.messages}
      isMessagesPending={messagesQuery.isPending}
      messagesError={
        messagesQuery.isError ? getErrorMessage(messagesQuery.error) : undefined
      }
      isRetryingMessages={messagesQuery.isFetching}
      onRetryMessages={() => {
        void messagesQuery.refetch();
      }}
      hasMoreMessages={messagesQuery.hasNextPage}
      isLoadingMoreMessages={messagesQuery.isFetchingNextPage}
      onLoadMoreMessages={async () => {
        const result = await messagesQuery.fetchNextPage();
        return {
          hasNextPage: Boolean(result.hasNextPage),
          ids: new Set(
            result.data?.pages.flatMap((page) =>
              page.messages.map((item) => item.id),
            ) ?? [],
          ),
        };
      }}
      onSendMessage={(text, replyToId, isCommand) =>
        sendMessageMutation.mutateAsync(
          isCommand
            ? { type: "command", input: text }
            : { type: "text", text, replyToId },
        )
      }
      onSendAudio={(blob, durationSec, replyToId) =>
        sendMessageMutation.mutateAsync({
          type: "audio",
          blob,
          durationSec,
          replyToId,
        })
      }
      onSendImage={(file, caption, replyToId) =>
        sendMessageMutation.mutateAsync({
          type: "image",
          file,
          caption,
          replyToId,
        })
      }
      isSendingMessage={sendMessageMutation.isPending}
      sendMessageError={
        sendMessageMutation.isError
          ? getErrorMessage(sendMessageMutation.error)
          : undefined
      }
    />
  );
}

type ChatThreadStatusProps = {
  pending?: boolean;
  message?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
};

function ChatThreadStatus({
  pending = false,
  message,
  onRetry,
  isRetrying = false,
}: ChatThreadStatusProps) {
  return (
    <section
      className="chat-wallpaper flex h-full min-h-0 flex-1 flex-col"
      aria-busy={pending || isRetrying}
    >
      <div className="flex min-h-14 shrink-0 items-center px-2 pt-[env(safe-area-inset-top)] md:hidden">
        <Button
          variant="ghost"
          size="icon"
          nativeButton={false}
          className="shrink-0 text-foreground hover:bg-foreground/10 dark:text-white dark:hover:bg-white/10"
          aria-label="Back to conversations"
          render={<Link to={chatPaths.home} />}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        {pending ? (
          <Spinner
            className="text-foreground dark:text-white"
            label="Loading conversation"
          />
        ) : (
          <>
            <p
              role="alert"
              className="max-w-xs text-sm text-foreground/70 dark:text-white/70"
            >
              {message}
            </p>
            {onRetry ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-4"
                disabled={isRetrying}
                aria-busy={isRetrying}
                onClick={onRetry}
              >
                {isRetrying ? <Spinner size="sm" label="" /> : null}
                Try again
              </Button>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
