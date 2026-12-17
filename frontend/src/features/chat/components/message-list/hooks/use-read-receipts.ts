import { useMe } from "@/features/auth";
import type { ChatMessage, ConversationListItem } from "../../../types";
import type { SeenReceipt } from "../../message-bubble/seen-receipts";
import {
  readReceiptsByMessage,
  type ReadCursor,
} from "../lib/message-helpers";

type ReadReceipts = {
  currentUserId: string | undefined;
  seenByMessageId: Map<string, SeenReceipt[]>;
};

export function useReadReceipts(
  conversation: ConversationListItem,
  messages: readonly ChatMessage[],
): ReadReceipts {
  const { data: me } = useMe();
  const readers = readCursors(conversation, me?.id);

  return {
    currentUserId: me?.id,
    seenByMessageId: readReceiptsByMessage(messages, readers),
  };
}

function readCursors(
  conversation: ConversationListItem,
  currentUserId: string | undefined,
): readonly ReadCursor[] {
  if (conversation.type === "group") {
    return (conversation.members ?? []).filter(
      (member) => member.id !== currentUserId,
    );
  }
  return conversation.anotherUser ? [conversation.anotherUser] : [];
}
