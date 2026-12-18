import type { QueryClient } from "@tanstack/react-query";
import type { Socket } from "socket.io-client";
import {
  bindCallSocket,
  handleCallAccepted,
  handleCallDismiss,
  handleCallEnded,
  handleCallIncoming,
  handleCallSignal,
  handleCallSocketDisconnect,
  releaseCallLocally,
  unbindCallSocket,
} from "@/features/calls/call-controller";
import { messageQueryKeys } from "../constants/message-query-keys";
import { createMessageDeletedHandler } from "./handlers/message-deleted";
import { createMessageReadHandler } from "./handlers/message-read";
import { createMessageUpdatedHandler } from "./handlers/message-updated";
import { createNewMessageHandler } from "./handlers/new-message";
import { createPresenceUpdateHandler } from "./handlers/presence-update";
import { createReconnectHandler } from "./handlers/reconnect";
import { createTypingUpdateHandler } from "./handlers/typing-update";
import { createUserUpdatedHandler } from "./handlers/user-updated";
import { resetTypingUsers } from "./typing-store";
import { queryKeys } from "@/lib/query-keys";

export type RealtimeContext = {
  queryClient: QueryClient;
  userId: string;
  getActiveConversationId: () => string | undefined;
};

export function registerRealtimeHandlers(
  socket: Socket,
  context: RealtimeContext,
) {
  bindCallSocket(socket);
  const emitVisibility = () => {
    socket.emit("app:visibility", document.visibilityState === "visible");
  };
  const reconnect = createReconnectHandler(context);
  const handleConnect = () => {
    emitVisibility();
    reconnect();
  };
  const conversationChanged = ({
    conversationId,
  }: {
    conversationId: string;
  }) => {
    void context.queryClient.invalidateQueries({
      queryKey: queryKeys.conversations(context.userId),
    });
    void context.queryClient.invalidateQueries({
      queryKey: queryKeys.conversation(context.userId, conversationId),
      exact: true,
    });
    void context.queryClient.invalidateQueries({
      queryKey: messageQueryKeys.conversation(context.userId, conversationId),
    });
  };
  const handlers = {
    connect: handleConnect,
    newMessage: createNewMessageHandler(context),
    "message:updated": createMessageUpdatedHandler(context),
    "message:deleted": createMessageDeletedHandler(context),
    "conversation:changed": conversationChanged,
    "message:read": createMessageReadHandler(context),
    "presence:update": createPresenceUpdateHandler(context),
    "typing:update": createTypingUpdateHandler(context),
    "user:updated": createUserUpdatedHandler(context),
    "call:incoming": handleCallIncoming,
    "call:accepted": handleCallAccepted,
    "call:signal": handleCallSignal,
    "call:ended": handleCallEnded,
    "call:dismiss": handleCallDismiss,
    disconnect: () => {
      resetTypingUsers();
      handleCallSocketDisconnect();
    },
  } satisfies Record<string, (...args: never[]) => void>;

  const events = Object.keys(handlers) as (keyof typeof handlers)[];
  for (const event of events) {
    socket.on(event, handlers[event]);
  }
  window.addEventListener("visibilitychange", emitVisibility);
  window.addEventListener("focus", emitVisibility);
  window.addEventListener("blur", emitVisibility);
  if (socket.connected) emitVisibility();

  return () => {
    for (const event of events) {
      socket.off(event, handlers[event]);
    }
    unbindCallSocket(socket);
    releaseCallLocally();
    window.removeEventListener("visibilitychange", emitVisibility);
    window.removeEventListener("focus", emitVisibility);
    window.removeEventListener("blur", emitVisibility);
  };
}
