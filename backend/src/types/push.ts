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
};
export type BrowserSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};
