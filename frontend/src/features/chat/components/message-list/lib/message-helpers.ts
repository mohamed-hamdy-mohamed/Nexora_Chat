import type { ChatMessage, ConversationListItem } from "../../../types";
import type { SeenReceipt } from "../../message-bubble/seen-receipts";
import { messageSenderLabel } from "../../../lib/conversations";

export type ReadCursor = {
  id: string;
  username: string;
  avatarUrl?: string | null;
  lastReadMessageId?: string | null;
};

export function messageAvatarUrl(
  conversation: ConversationListItem,
  message: ChatMessage,
): string | null {
  if (message.type === "system" || message.direction === "outgoing") {
    return null;
  }
  if (conversation.type === "direct") {
    return conversation.anotherUser?.avatarUrl ?? null;
  }
  return (
    conversation.members?.find((member) => member.id === message.senderId)
      ?.avatarUrl ?? null
  );
}

export function replySenderName(
  conversation: ConversationListItem,
  replyTo: ChatMessage["replyTo"],
  currentUserId: string | undefined,
): string | null {
  if (!replyTo) return null;
  return messageSenderLabel(conversation, {
    direction: replyTo.senderId === currentUserId ? "outgoing" : "incoming",
    senderId: replyTo.senderId,
  });
}

export function findMessageElement(
  container: ParentNode | null,
  messageId: string,
): HTMLElement | null {
  const node = container?.querySelector(
    `[data-message-id="${CSS.escape(messageId)}"]`,
  );
  return node instanceof HTMLElement ? node : null;
}

/** True when older messages were inserted above a message that is still loaded. */
export function isOlderMessagesPrepended(
  messages: readonly ChatMessage[],
  previousFirstMessageId: string | null,
): boolean {
  if (previousFirstMessageId === null || messages.length === 0) return false;
  if (messages[0]?.id === previousFirstMessageId) return false;
  return messages.some((message) => message.id === previousFirstMessageId);
}

/** True when `ids` contains a message that is not already in `messages`. */
export function hasNewMessageId(
  messages: readonly ChatMessage[],
  ids: ReadonlySet<string>,
): boolean {
  if (ids.size === 0) return false;
  const knownIds = new Set(messages.map((message) => message.id));
  for (const id of ids) {
    if (!knownIds.has(id)) return true;
  }
  return false;
}

/** Latest outgoing message covered by one reader's cursor. Same comparison as direct chats. */
export function latestReadOutgoingId(
  messages: readonly ChatMessage[],
  lastReadMessageId: string | null | undefined,
): string | undefined {
  if (!lastReadMessageId) return undefined;

  return messages.findLast(
    (message) =>
      message.type !== "system" &&
      message.direction === "outgoing" &&
      message.id <= lastReadMessageId,
  )?.id;
}

export function readReceiptsByMessage(
  messages: readonly ChatMessage[],
  readers: readonly ReadCursor[],
): Map<string, SeenReceipt[]> {
  const seenByMessageId = new Map<string, SeenReceipt[]>();

  for (const reader of readers) {
    const messageId = latestReadOutgoingId(messages, reader.lastReadMessageId);
    if (!messageId) continue;

    const receipts = seenByMessageId.get(messageId) ?? [];
    receipts.push({
      id: reader.id,
      username: reader.username,
      avatarUrl: reader.avatarUrl ?? null,
    });
    seenByMessageId.set(messageId, receipts);
  }

  return seenByMessageId;
}
