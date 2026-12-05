import type { ChatMessage, ConversationListItem } from "../types";

const deletedUserLabel = "Deleted user";
const unnamedGroupLabel = "Unnamed group";

export const groupNameMaxLength = 50;
/** Other people only. The signed-in user is added by the server. */
export const groupMemberMaxCount = 49;

export function memberCountLabel(count: number) {
  return count === 1 ? "1 member" : `${count} members`;
}

export function conversationTitle(conversation: ConversationListItem): string {
  if (conversation.type === "group") {
    return conversation.name?.trim() || unnamedGroupLabel;
  }

  return conversation.anotherUser?.username.trim() || deletedUserLabel;
}

/**
 * Label above a message bubble: "You" for my messages, the other user's name
 * in a direct chat, and the sender's own name in a group.
 */

export function messageSenderLabel(
  conversation: ConversationListItem,
  message: Pick<ChatMessage, "direction" | "senderId">,
) {
  if (message.direction === "outgoing") return "You";
  if (conversation.type === "direct") return conversationTitle(conversation);

  return (
    conversation.members?.find((member) => member.id === message.senderId)
      ?.username ?? "Former member"
  );
}

/**
 * System text is stored as "{actor} added …".
 * When the actor is the signed-in user, that leading name is shown as "You".
 */
export function systemMessageText(
  text: string,
  senderId: string,
  currentUser: { id: string; username: string } | null | undefined,
) {
  if (!currentUser || senderId !== currentUser.id) return text;

  const actor = currentUser.username;
  if (!actor) return text;
  if (text === actor) return "You";

  const prefix = `${actor} `;
  if (!text.startsWith(prefix)) return text;

  return `You ${text.slice(prefix.length)}`;
}
