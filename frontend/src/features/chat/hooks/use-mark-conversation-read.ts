import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api-error";
import { markConversationRead } from "../api";
import { clearUnread } from "../lib/conversation-cache";
import type { ChatMessage, ConversationListItem } from "../types";

export function useMarkConversationRead(
  conversation: ConversationListItem | undefined,
  messages: readonly ChatMessage[],
) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const sentReadMessageIds = useRef(new Set<string>());
  const newestMessage = messages.at(-1);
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

    const conversationId = conversation.id;
    const messageId = newestMessage.id;

    const sendReadReceipt = () => {
      if (
        document.visibilityState !== "visible" ||
        !document.hasFocus() ||
        sentReadMessageIds.current.has(messageId)
      ) {
        return;
      }

      sentReadMessageIds.current.add(messageId);
      void markConversationRead(conversationId, messageId)
        .then(() => {
          clearUnread(queryClient, conversationId);
        })
        .catch((error: unknown) => {
          sentReadMessageIds.current.delete(messageId);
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
}
