import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { queryKeys } from "@/lib/query-keys";
import { startDirectConversation } from "../api";
import { invalidateConversations } from "../lib/conversation-cache";
import { chatPaths } from "../paths";

export function useStartDirectConversation() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (userId: string) => startDirectConversation(userId),
    onSuccess: (conversation) => {
      queryClient.setQueryData(
        queryKeys.conversation(conversation.id),
        conversation,
      );
      invalidateConversations(queryClient);
      navigate(chatPaths.conversation(conversation.id));
    },
  });
}
