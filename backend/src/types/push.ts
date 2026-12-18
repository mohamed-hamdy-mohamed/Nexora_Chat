export type PushPayload = {
  title: string;
  body: string;
  senderName: string;
  message: string;
  timestamp: number;
  badgeCount?: number;
  conversationId: string;
  url: string;
  tag: string;
  kind?: "call";
  call?: {
    callId: string;
    conversationId: string;
    video: boolean;
    from: {
      id: string;
      username: string;
      avatarUrl: string | null;
    };
  };
};
export type BrowserSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};
