import { useEffect, useRef } from "react";
import { useMe } from "@/features/auth";
import {
  useAddGroupMembers,
  useConversation,
  useDeleteGroup,
  useDeleteMyMembership,
  useLeaveGroup,
  useRemoveGroupMember,
  useSetGroupMemberRole,
  useUpdateGroupName,
} from "../../hooks";
import { groupMemberMaxCount } from "../../lib/conversations";
import type { ConversationMember } from "../../types";
import type {
  GroupMemberAction,
  GroupMemberRowActions,
} from "./group-member-row";

export function useGroupInfoData(
  conversationId: string,
  open: boolean,
  fallbackName: string,
) {
  const requested = useRef(false);
  const { data: me } = useMe();
  const query = useConversation(conversationId);
  const members = query.data?.type === "group" ? query.data.members : undefined;
  const currentMember = members?.find((member) => member.id === me?.id);
  const membershipStatus = query.data?.membershipStatus;
  const isFormerMember =
    membershipStatus === "left" || membershipStatus === "removed";
  const isAdmin = !isFormerMember && currentMember?.role === "admin";
  const isOwner = !isFormerMember && currentMember?.isOwner === true;
  const groupName = query.data?.name?.trim() || fallbackName;
  const add = useAddGroupMembers(conversationId);
  const remove = useRemoveGroupMember(conversationId);
  const setRole = useSetGroupMemberRole(conversationId);
  const updateName = useUpdateGroupName(conversationId);
  const leave = useLeaveGroup(conversationId);
  const deleteGroup = useDeleteGroup(conversationId);
  const deleteMembership = useDeleteMyMembership(conversationId);
  const adminCount =
    members?.filter((member) => member.role === "admin").length ?? 0;
  const maxSelected = Math.max(
    0,
    groupMemberMaxCount + 1 - (members?.length ?? 0),
  );
  const roleVariables = setRole.isPending ? setRole.variables : undefined;
  const pendingAction = remove.isPending
    ? `${remove.variables}:remove`
    : roleVariables
      ? `${roleVariables.userId}:${roleVariables.role === "admin" ? "promote" : "demote"}`
      : null;
  const rowActions: GroupMemberRowActions = {
    currentUserId: me?.id,
    adminCount,
    disabled: remove.isPending || setRole.isPending,
    pendingAction,
    onAction: isAdmin
      ? (member: ConversationMember, action: GroupMemberAction) => {
          if (action === "remove") {
            remove.mutate(member.id);
          } else {
            setRole.mutate({
              userId: member.id,
              role: action === "promote" ? "admin" : "member",
            });
          }
        }
      : undefined,
  };

  useEffect(() => {
    if (!open) {
      requested.current = false;
      return;
    }
    if (members || query.isPending || query.isFetching || requested.current)
      return;
    requested.current = true;
    void query.refetch();
  }, [members, open, query.isFetching, query.isPending, query.refetch]);

  return {
    query,
    members,
    currentMember,
    isAdmin,
    isOwner,
    isFormerMember,
    groupName,
    onlineCount: members?.filter((member) => member.isOnline).length ?? 0,
    maxSelected,
    isLoading: !members && (query.isPending || query.isFetching),
    rowActions,
    add,
    updateName,
    leave,
    deleteGroup,
    deleteMembership,
  };
}
