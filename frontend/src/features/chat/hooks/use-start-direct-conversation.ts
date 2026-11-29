import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useMe } from "@/features/auth";
import { queryKeys } from "@/lib/query-keys";
import { startDirectConversation } from "../api";
import { invalidateConversations } from "../lib/conversation-cache";
import { chatPaths } from "../paths";

export function useStartDirectConversation() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: (userId: string) => startDirectConversation(userId),
    onSuccess: (conversation) => {
      const userId = me?.id;
      if (userId) {
        queryClient.setQueryData(
          queryKeys.conversation(userId, conversation.id),
          conversation,
        );
        invalidateConversations(queryClient, userId);
      }
      navigate(chatPaths.conversation(conversation.id));
    },
  });
}
