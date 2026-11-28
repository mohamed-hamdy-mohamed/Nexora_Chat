import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sendMessage } from "../api";
import {
  bumpConversation,
  invalidateConversations,
} from "../lib/conversation-cache";
import { addMessageToCache } from "../lib/message-cache";

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) => sendMessage(conversationId, text),
    onSuccess: (message) => {
      addMessageToCache(queryClient, conversationId, message);
      if (
        !bumpConversation(
          queryClient,
          conversationId,
          message.createdAt,
          message.text,
        )
      ) {
        invalidateConversations(queryClient);
      }
    },
  });
}
