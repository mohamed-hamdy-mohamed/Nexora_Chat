import { resetTypingUsers } from "./typing-store";

/** Clears in-memory chat state that is not stored in the query cache. */
export function resetChatSession() {
  resetTypingUsers();
}
