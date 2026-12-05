import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import {
  addConversationMembers,
  deleteGroupConversation,
  deleteMyMembership,
  leaveConversation,
  removeConversationMember,
  updateConversationMemberRole,
  updateGroupConversationName,
} from "../api";
import { messageQueryKeys } from "../constants/message-query-keys";
import { chatPaths } from "../paths";
import type { ConversationListItem } from "../types";

type MutationFunction<TVariables> = (
  conversationId: string,
  variables: TVariables,
) => Promise<void>;

function useGroupMutation<TVariables>(
  conversationId: string,
  mutationFn: MutationFunction<TVariables>,
  removeConversationOnSuccess = false,
  navigateHomeOnSuccess = removeConversationOnSuccess,
) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useMe();

  return useMutation({
    mutationFn: (variables: TVariables) =>
      mutationFn(conversationId, variables),
    onSuccess: () => {
      const userId = me?.id;
      if (userId) {
        const detailKey = queryKeys.conversation(userId, conversationId);
        const messageKey = messageQueryKeys.conversation(
          userId,
          conversationId,
        );

        void queryClient.invalidateQueries({
          queryKey: queryKeys.conversations(userId),
        });
        void queryClient.invalidateQueries({
          queryKey: detailKey,
          exact: true,
        });

        if (removeConversationOnSuccess) {
          void queryClient.cancelQueries({ queryKey: detailKey, exact: true });
          void queryClient.cancelQueries({ queryKey: messageKey, exact: true });
          queryClient.removeQueries({ queryKey: detailKey, exact: true });
          queryClient.removeQueries({ queryKey: messageKey, exact: true });
          queryClient.setQueryData<ConversationListItem[]>(
            queryKeys.conversations(userId),
            (conversations) =>
              conversations?.filter(
                (conversation) => conversation.id !== conversationId,
              ),
          );
        }
      }

      if (navigateHomeOnSuccess) {
        navigate(chatPaths.home, { replace: true });
      }
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useAddGroupMembers(conversationId: string) {
  return useGroupMutation(conversationId, addConversationMembers);
}

export function useRemoveGroupMember(conversationId: string) {
  return useGroupMutation(conversationId, removeConversationMember);
}

export function useLeaveGroup(conversationId: string) {
  return useGroupMutation(
    conversationId,
    (id) => leaveConversation(id),
    false,
    true,
  );
}

export function useSetGroupMemberRole(conversationId: string) {
  return useGroupMutation(
    conversationId,
    (id, variables: { userId: string; role: "admin" | "member" }) =>
      updateConversationMemberRole(id, variables.userId, variables.role),
  );
}

export function useUpdateGroupName(conversationId: string) {
  return useGroupMutation(conversationId, (id, name: string) =>
    updateGroupConversationName(id, name),
  );
}

export function useDeleteGroup(conversationId: string) {
  return useGroupMutation(
    conversationId,
    (id) => deleteGroupConversation(id),
    true,
  );
}

export function useDeleteMyMembership(conversationId: string) {
  return useGroupMutation(
    conversationId,
    (id) => deleteMyMembership(id),
    true,
  );
}
