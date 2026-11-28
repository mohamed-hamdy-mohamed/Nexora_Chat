import { queryKeys } from "@/lib/query-keys";
import { messageQueryKeys } from "../../constants/message-query-keys";
import { invalidateConversations } from "../../lib/conversation-cache";
import type { RealtimeContext } from "../register-handlers";

export function createReconnectHandler({
  queryClient,
  getActiveConversationId,
}: RealtimeContext) {
  let hasConnected = false;

  return () => {
    if (!hasConnected) {
      hasConnected = true;
      return;
    }

    invalidateConversations(queryClient);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.conversationDetails,
    });

    const activeId = getActiveConversationId();
    if (activeId) {
      void queryClient.invalidateQueries({
        queryKey: messageQueryKeys.conversation(activeId),
      });
    }
  };
}
