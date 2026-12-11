import type { QueryClient } from "@tanstack/react-query";
import type { Socket } from "socket.io-client";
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
    connect: createReconnectHandler(context),
    newMessage: createNewMessageHandler(context),
    "message:updated": createMessageUpdatedHandler(context),
    "message:deleted": createMessageDeletedHandler(context),
    "conversation:changed": conversationChanged,
    "message:read": createMessageReadHandler(context),
    "presence:update": createPresenceUpdateHandler(context),
    "typing:update": createTypingUpdateHandler(context),
    "user:updated": createUserUpdatedHandler(context),
    disconnect: resetTypingUsers,
  } satisfies Record<string, (...args: never[]) => void>;

  const events = Object.keys(handlers) as (keyof typeof handlers)[];
  for (const event of events) {
    socket.on(event, handlers[event]);
  }

  return () => {
    for (const event of events) {
      socket.off(event, handlers[event]);
    }
  };
}
