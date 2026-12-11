import {
  clearUnread,
  setAnotherUserLastReadMessage,
} from "../../lib/conversation-cache";
import type { RealtimeContext } from "../register-handlers";

type MessageReadPayload = {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
};

export function createMessageReadHandler({
  queryClient,
  userId: currentUserId,
}: RealtimeContext) {
  return ({
    conversationId,
    userId,
    lastReadMessageId,
  }: MessageReadPayload) => {
    if (userId === currentUserId) {
      clearUnread(queryClient, conversationId);
      return;
    }

    setAnotherUserLastReadMessage(
      queryClient,
      currentUserId,
      conversationId,
      userId,
      lastReadMessageId,
    );
  };
}
