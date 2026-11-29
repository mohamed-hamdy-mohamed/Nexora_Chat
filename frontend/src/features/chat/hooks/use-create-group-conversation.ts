import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useMe } from "@/features/auth";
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
  const { data: me } = useMe();

  return useMutation({
    mutationFn: ({ name, memberIds }: CreateGroupInput) =>
      createGroupConversation(name, memberIds),
    onSuccess: (conversation) => {
      const userId = me?.id;
      if (userId) {
        queryClient.setQueryData(
          queryKeys.conversation(userId, conversation.id),
          conversation,
        );
        void queryClient.invalidateQueries({
          queryKey: queryKeys.conversation(userId, conversation.id),
        });
        invalidateConversations(queryClient, userId);
      }
      navigate(chatPaths.conversation(conversation.id));
    },
  });
}
