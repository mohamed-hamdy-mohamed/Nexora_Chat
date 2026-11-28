export type MessageDirection = "incoming" | "outgoing";

export type ConversationType = "direct" | "group";

export type ConversationUser = {
  id: string;
  username: string;
  isOnline: boolean;
  lastReadMessageId: string | null;
};

/** Member returned by `GET /conversations/:id` for group conversations. */
export type ConversationMember = {
  id: string;
  username: string;
  role: "admin" | "member";
  isOnline: boolean;
  /** Read cursor, same value direct chats expose on `anotherUser`. */
  lastReadMessageId: string | null;
};

export type ConversationListItem = {
  id: string;
  type: ConversationType;
  name: string | null;
  anotherUser: ConversationUser | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
  /** Present on group conversation details. Omitted from the conversation list. */
  members?: ConversationMember[];
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  direction: MessageDirection;
  body: string;
  sentAt: string;
  senderId: string;
};

export type MessageItem = {
  id: string;
  text: string;
  senderId: string;
  conversationId: string;
  createdAt: string;
};

export type MessageListResponse = {
  messages: MessageItem[];
  nextCursor: string | null;
};
