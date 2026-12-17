import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { sendAudioMessage, sendImageMessage, sendMessage } from "../api";
import {
  bumpConversation,
  invalidateConversations,
} from "../lib/conversation-cache";
import { addMessageToCache } from "../lib/message-cache";

type SendMessageVariables =
  | { type: "text"; text: string; replyToId?: string }
  | { type: "audio"; blob: Blob; durationSec: number; replyToId?: string }
  | { type: "image"; file: File; caption: string; replyToId?: string };

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: (message: SendMessageVariables) =>
      message.type === "audio"
        ? sendAudioMessage(
            conversationId,
            message.blob,
            message.durationSec,
            message.replyToId,
          )
        : message.type === "image"
          ? sendImageMessage(
              conversationId,
              message.file,
              message.caption,
              message.replyToId,
            )
          : sendMessage(conversationId, {
              text: message.text,
              ...(message.replyToId ? { replyToId: message.replyToId } : {}),
            }),
    onSuccess: (message) => {
      const userId = me?.id;
      if (!userId) return;

      addMessageToCache(queryClient, userId, conversationId, message);
      const preview =
        message.type === "audio"
          ? "🎤 Voice message"
          : message.type === "image"
            ? "📷 Photo"
            : message.text;
      if (
        !bumpConversation(
          queryClient,
          userId,
          conversationId,
          message.createdAt,
          preview,
        )
      ) {
        invalidateConversations(queryClient, userId);
      }
    },
  });
}
