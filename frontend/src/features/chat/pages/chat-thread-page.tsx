import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import { useMe } from "@/features/auth";
import { getErrorMessage, isNotFound } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";
import { ChatEmptyState, ChatThread } from "../components";
import { markConversationRead } from "../api";
import { clearUnread } from "../lib/conversation-cache";
import { useConversation, useMessages, useSendMessage } from "../hooks";
import { chatPaths } from "../paths";

export function ChatThreadPage() {
  const { conversationId } = useParams();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const conversationQuery = useConversation(conversationId);
  const messagesQuery = useMessages(conversationId);
  const sendMessageMutation = useSendMessage(conversationId ?? "");
  const sentReadMessageIds = useRef(new Set<string>());
  const conversation = conversationQuery.data;
  const newestMessage = messagesQuery.messages.at(-1);
  const canSendReadReceipt =
    conversation?.membershipStatus !== "left" &&
    conversation?.membershipStatus !== "removed";

  useEffect(() => {
    if (
      !canSendReadReceipt ||
      !conversation?.id ||
      !me?.id ||
      !newestMessage ||
      newestMessage.direction !== "incoming"
    ) {
      return;
    }

    const sendReadReceipt = () => {
      if (
        document.visibilityState !== "visible" ||
        !document.hasFocus() ||
        sentReadMessageIds.current.has(newestMessage.id)
      ) {
        return;
      }

      sentReadMessageIds.current.add(newestMessage.id);
      void markConversationRead(conversation.id, newestMessage.id)
        .then(() => {
          clearUnread(queryClient, conversation.id);
        })
        .catch((error: unknown) => {
          toast.error(getErrorMessage(error));
        });
    };

    sendReadReceipt();
    document.addEventListener("visibilitychange", sendReadReceipt);
    window.addEventListener("focus", sendReadReceipt);

    return () => {
      document.removeEventListener("visibilitychange", sendReadReceipt);
      window.removeEventListener("focus", sendReadReceipt);
    };
  }, [
    canSendReadReceipt,
    conversation?.id,
    me?.id,
    newestMessage?.direction,
    newestMessage?.id,
    queryClient,
  ]);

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
      onLoadMoreMessages={() => {
        void messagesQuery.fetchNextPage();
      }}
      onSendMessage={(text) =>
        sendMessageMutation.mutateAsync({ type: "text", text })
      }
      onSendAudio={(blob, durationSec) =>
        sendMessageMutation.mutateAsync({ type: "audio", blob, durationSec })
      }
      onSendImage={(file, caption) =>
        sendMessageMutation.mutateAsync({ type: "image", file, caption })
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
