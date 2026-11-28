import type { QueryClient } from "@tanstack/react-query";
import type { Socket } from "socket.io-client";
import { createMessageReadHandler } from "./handlers/message-read";
import { createNewMessageHandler } from "./handlers/new-message";
import { createPresenceUpdateHandler } from "./handlers/presence-update";
import { createReconnectHandler } from "./handlers/reconnect";
import { createTypingUpdateHandler } from "./handlers/typing-update";
import { resetTypingUsers } from "./typing-store";

export type RealtimeContext = {
  queryClient: QueryClient;
  userId: string;
  getActiveConversationId: () => string | undefined;
};

export function registerRealtimeHandlers(
  socket: Socket,
  context: RealtimeContext,
) {
  const handlers = {
    connect: createReconnectHandler(context),
    newMessage: createNewMessageHandler(context),
    "message:read": createMessageReadHandler(context),
    "presence:update": createPresenceUpdateHandler(context),
    "typing:update": createTypingUpdateHandler(context),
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
