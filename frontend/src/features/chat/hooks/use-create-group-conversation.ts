import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { queryKeys } from "@/lib/query-keys";
import { createGroupConversation } from "../api";
import { invalidateConversations } from "../lib/conversation-cache";
import { chatPaths } from "../paths";

type CreateGroupInput = {
  name: string;
  memberIds: string[];
};

export function useCreateGroupConversation() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ name, memberIds }: CreateGroupInput) =>
      createGroupConversation(name, memberIds),
    onSuccess: (conversation) => {
      queryClient.setQueryData(
        queryKeys.conversation(conversation.id),
        conversation,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.conversation(conversation.id),
      });
      invalidateConversations(queryClient);
      navigate(chatPaths.conversation(conversation.id));
    },
  });
}
