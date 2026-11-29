export const queryKeys = {
  me: ["auth", "me"] as const,
  userSearch: (term: string) => ["users", "search", term] as const,
  conversations: (userId: string) => ["conversations", userId, "list"] as const,
  conversationDetails: (userId: string) =>
    ["conversations", userId, "detail"] as const,
  conversation: (userId: string, conversationId: string) =>
    ["conversations", userId, "detail", conversationId] as const,
};
