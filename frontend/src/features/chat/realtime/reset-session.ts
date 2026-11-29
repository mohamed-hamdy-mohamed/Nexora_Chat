import { resetTypingUsers } from "./typing-store";
import { resetUnread } from "./unread-store";

/** Clears in-memory chat state that is not stored in the query cache. */
export function resetChatSession() {
  resetUnread();
  resetTypingUsers();
}
