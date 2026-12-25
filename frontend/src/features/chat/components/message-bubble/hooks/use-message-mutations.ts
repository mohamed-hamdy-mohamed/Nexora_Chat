import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api-error";
import { deleteMessage, editMessage } from "../../../api";
import { messageQueryKeys } from "../../../constants/message-query-keys";
import { invalidateConversations } from "../../../lib/conversation-cache";
import {
  patchRepliesTo,
  removeMessageFromCache,
  updateMessageInCache,
} from "../../../lib/message-cache";
import type { MessageItem, MessageListResponse } from "../../../types";

export type MessageDeleteScope = "me" | "everyone";

function deletedMessageItem(message: MessageItem): MessageItem {
  if (message.type === "system") return message;
  return { ...message, text: "", audio: null, image: null, deleted: true };
}

function cachedMessage(
  queryClient: QueryClient,
  userId: string,
  conversationId: string,
  messageId: string,
) {
  const data = queryClient.getQueryData<InfiniteData<MessageListResponse>>(
    messageQueryKeys.conversation(userId, conversationId),
  );
  return data?.pages
    .flatMap((page) => page.messages)
    .find((item) => item.id === messageId);
}

export function useEditMessage(conversationId: string, messageId: string) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: (text: string) => editMessage(conversationId, messageId, text),
    onSuccess: (updated) => {
      const userId = me?.id;
      if (!userId || !updated) return;
      updateMessageInCache(queryClient, userId, conversationId, updated);
      patchRepliesTo(queryClient, userId, messageId, {
        snippet:
          updated.type === "audio" || updated.type === "system"
            ? ""
            : updated.text.slice(0, 100),
        deleted: updated.deleted === true,
      });
      invalidateConversations(queryClient, userId);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
}

function applyDeletedMessage(
  queryClient: QueryClient,
  userId: string,
  conversationId: string,
  messageId: string,
  scope: MessageDeleteScope,
) {
  if (scope === "me") {
    removeMessageFromCache(queryClient, userId, conversationId, messageId);
    return;
  }

  const existing = cachedMessage(
    queryClient,
    userId,
    conversationId,
    messageId,
  );
  if (existing) {
    updateMessageInCache(
      queryClient,
      userId,
      conversationId,
      deletedMessageItem(existing),
    );
  }
  patchRepliesTo(queryClient, userId, messageId, {
    snippet: "",
    deleted: true,
  });
}

export function useDeleteMessage(conversationId: string, messageId: string) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: (scope: MessageDeleteScope) =>
      deleteMessage(conversationId, messageId, scope),
    onSuccess: (_result, scope) => {
      const userId = me?.id;
      if (!userId) return;
      applyDeletedMessage(
        queryClient,
        userId,
        conversationId,
        messageId,
        scope,
      );
      invalidateConversations(queryClient, userId);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteMessages(conversationId: string) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: async ({
      messageIds,
      scope,
    }: {
      messageIds: readonly string[];
      scope: MessageDeleteScope;
    }) => {
      for (const messageId of messageIds) {
        await deleteMessage(conversationId, messageId, scope);
        const userId = me?.id;
        if (!userId) continue;
        applyDeletedMessage(
          queryClient,
          userId,
          conversationId,
          messageId,
          scope,
        );
      }
    },
    onSuccess: () => {
      const userId = me?.id;
      if (!userId) return;
      invalidateConversations(queryClient, userId);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
}
