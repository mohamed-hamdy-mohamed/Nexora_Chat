import type { ConversationMember } from "../../types";
import {
  GroupMemberRow,
  type GroupMemberRowActions,
} from "../group-info/group-member-row";

type GroupMemberListProps = {
  members: readonly ConversationMember[];
  groupName: string;
  actions: GroupMemberRowActions;
};

export function GroupMemberList({
  members,
  groupName,
  actions,
}: GroupMemberListProps) {
  return (
    <ul aria-label="Group members" className="flex flex-col">
      {members.map((member) => (
        <GroupMemberRow
          key={member.id}
          member={member}
          groupName={groupName}
          actions={actions}
        />
      ))}
    </ul>
  );
}
