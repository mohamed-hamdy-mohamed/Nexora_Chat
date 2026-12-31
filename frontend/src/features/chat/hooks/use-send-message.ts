import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import type { CommandResult } from "../api";
import {
  sendAudioMessage,
  sendCommand,
  sendImageMessage,
  sendMessage,
} from "../api";
import type { MessageItem } from "../types";
import {
  bumpConversation,
  invalidateConversations,
} from "../lib/conversation-cache";
import { addMessageToCache } from "../lib/message-cache";

type SendMessageVariables =
  | { type: "text"; text: string; replyToId?: string }
  | { type: "audio"; blob: Blob; durationSec: number; replyToId?: string }
  | { type: "image"; file: File; caption: string; replyToId?: string }
  | { type: "command"; input: string };

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return useMutation<MessageItem | CommandResult, Error, SendMessageVariables>({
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
          : message.type === "command"
            ? sendCommand(conversationId, message.input)
            : sendMessage(conversationId, {
                text: message.text,
                ...(message.replyToId ? { replyToId: message.replyToId } : {}),
              }),
    onSuccess: (result) => {
      if ("kind" in result) {
        if (result.kind === "ephemeral") return;
        const message = result.message;
        const userId = me?.id;
        if (!userId) return;
        addMessageToCache(queryClient, userId, conversationId, message);
        const preview = message.text;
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
        return;
      }
      const message = result;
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
