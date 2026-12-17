export type MessageDirection = "incoming" | "outgoing";

export type ConversationType = "direct" | "group";

export type ConversationUser = {
  id: string;
  username: string;
  isOnline: boolean;
  lastReadMessageId: string | null;
  avatarUrl: string | null;
};

export type MembershipStatus = "active" | "left" | "removed";

/** Member returned by `GET /conversations/:id` for group conversations. */
export type ConversationMember = {
  id: string;
  username: string;
  role: "admin" | "member";
  isOwner: boolean;
  isOnline: boolean;
  /** Read cursor, same value direct chats expose on `anotherUser`. */
  lastReadMessageId: string | null;
  avatarUrl: string | null;
};

export type ConversationListItem = {
  id: string;
  type: ConversationType;
  name: string | null;
  avatarUrl: string | null;
  anotherUser: ConversationUser | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
  /**
   * Signed-in user's membership. Missing means active.
   * List and detail responses send this as `memberShipStatus`.
   */
  membershipStatus?: MembershipStatus;
  unreadCount: number;
  /** Present on group conversation details. Omitted from the conversation list. */
  members?: ConversationMember[];
};

export type MessageReply = {
  id: string;
  senderId: string;
  type: "text" | "audio" | "image" | "system";
  snippet: string;
  deleted: boolean;
};

type ChatMessageFields = {
  id: string;
  body: string;
  conversationId: string;
  direction: MessageDirection;
  sentAt: string;
  senderId: string;
  editedAt: string | null;
  deleted: boolean;
  replyTo: MessageReply | null;
  forwarded: boolean;
};

type AudioMessage = { url: string; durationSec: number };
type ImageMessage = { url: string; width: number; height: number };

export type ChatMessage =
  | (ChatMessageFields & { type: "text"; audio: null; image: null })
  | (ChatMessageFields & {
      type: "audio";
      audio: AudioMessage | null;
      image: null;
    })
  | (ChatMessageFields & {
      type: "image";
      audio: null;
      image: ImageMessage | null;
    })
  | (ChatMessageFields & { type: "system"; audio: null; image: null });

type MessageItemFields = {
  id: string;
  text: string;
  senderId: string;
  conversationId: string;
  createdAt: string;
  editedAt: string | null;
  deleted: boolean;
  replyTo: MessageReply | null;
  forwarded: boolean;
};

export type MessageItem =
  | (MessageItemFields & { type: "text"; audio?: null; image?: null })
  | (MessageItemFields & {
      type: "audio";
      audio?: AudioMessage | null;
      image?: null;
    })
  | (MessageItemFields & {
      type: "image";
      audio?: null;
      image: ImageMessage | null;
    })
  | (MessageItemFields & { type: "system"; audio: null; image: null });

type ReplyTarget = { replyToId?: string };

export type SendMessagePayload =
  | (ReplyTarget & { type?: "text"; text: string })
  | (ReplyTarget & {
      type: "audio";
      audio: { url: string; publicId: string; durationSec: number };
    })
  | (ReplyTarget & {
      type: "image";
      image: {
        url: string;
        publicId: string;
        width: number;
        height: number;
      };
      text?: string;
    });

export type MessageListResponse = {
  messages: MessageItem[];
  nextCursor: string | null;
};
