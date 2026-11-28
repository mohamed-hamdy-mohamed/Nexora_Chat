import { updateTypingUser } from "../typing-store";
import type { RealtimeContext } from "../register-handlers";

type TypingUpdatePayload = {
  conversationId: string;
  userId: string;
  isTyping: boolean;
};

export function createTypingUpdateHandler({
  userId: currentUserId,
}: RealtimeContext) {
  return (payload: TypingUpdatePayload) => {
    if (
      !payload ||
      typeof payload.conversationId !== "string" ||
      typeof payload.userId !== "string" ||
      typeof payload.isTyping !== "boolean" ||
      payload.userId === currentUserId
    ) {
      return;
    }

    updateTypingUser(payload.conversationId, payload.userId, payload.isTyping);
  };
}
