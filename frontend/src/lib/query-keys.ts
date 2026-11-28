const conversationDetailsKey = ["conversations", "detail"] as const;

export const queryKeys = {
  me: ["auth", "me"] as const,
  userSearch: (term: string) => ["users", "search", term] as const,
  conversations: ["conversations", "list"] as const,
  conversationDetails: conversationDetailsKey,
  conversation: (conversationId: string) =>
    [...conversationDetailsKey, conversationId] as const,
};
