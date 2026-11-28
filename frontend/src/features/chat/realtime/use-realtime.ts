import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMatch } from "react-router";
import { useMe } from "@/features/auth";
import { connectSocket, disconnectSocket } from "@/shared/socket/socket";
import { chatPaths } from "../paths";
import { registerRealtimeHandlers } from "./register-handlers";
import { clearUnread, resetUnread } from "./unread-store";

/** Keeps chat realtime handlers and the active conversation state synchronized; returns nothing. */
export function useRealtime() {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const match = useMatch(chatPaths.conversationPattern);
  const activeConversationId = match?.params.conversationId;
  const activeConversationIdRef = useRef(activeConversationId);
  const userId = me?.id;

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
    if (!activeConversationId) return;
    clearUnread(activeConversationId);
  }, [activeConversationId]);

  useEffect(() => {
    if (!userId) {
      resetUnread();
      return;
    }

    const unregister = registerRealtimeHandlers(connectSocket(), {
      queryClient,
      userId,
      getActiveConversationId: () => activeConversationIdRef.current,
    });

    return () => {
      unregister();
      disconnectSocket();
    };
  }, [queryClient, userId]);
}
