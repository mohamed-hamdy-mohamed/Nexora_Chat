import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { sendMessage } from "../api";
import {
  bumpConversation,
  invalidateConversations,
} from "../lib/conversation-cache";
import { addMessageToCache } from "../lib/message-cache";

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: (text: string) => sendMessage(conversationId, text),
    onSuccess: (message) => {
      const userId = me?.id;
      if (!userId) return;

      addMessageToCache(queryClient, userId, conversationId, message);
      if (
        !bumpConversation(
          queryClient,
          userId,
          conversationId,
          message.createdAt,
          message.text,
        )
      ) {
        invalidateConversations(queryClient, userId);
      }
    },
  });
}
