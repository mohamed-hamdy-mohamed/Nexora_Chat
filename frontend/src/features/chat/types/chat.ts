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

type ChatMessageFields = {
  id: string;
  body: string;
  conversationId: string;
  direction: MessageDirection;
  sentAt: string;
  senderId: string;
};

type AudioMessage = { url: string; durationSec: number };

export type ChatMessage =
  | (ChatMessageFields & { type: "text"; audio: null })
  | (ChatMessageFields & { type: "audio"; audio: AudioMessage | null })
  | (ChatMessageFields & { type: "system"; audio: null });

type MessageItemFields = {
  id: string;
  text: string;
  senderId: string;
  conversationId: string;
  createdAt: string;
};

export type MessageItem =
  | (MessageItemFields & { type: "text"; audio?: null })
  | (MessageItemFields & { type: "audio"; audio?: AudioMessage | null })
  | (MessageItemFields & { type: "system"; audio: null });

export type SendMessagePayload =
  | { type?: "text"; text: string }
  | {
      type: "audio";
      audio: { url: string; publicId: string; durationSec: number };
    };

export type MessageListResponse = {
  messages: MessageItem[];
  nextCursor: string | null;
};
