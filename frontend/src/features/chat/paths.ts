const conversationPath = "conversations/:conversationId";

export const chatPaths = {
  home: "/",
  conversationPath,
  conversationPattern: `/${conversationPath}`,
  conversation: (conversationId: string) =>
    `/conversations/${encodeURIComponent(conversationId)}`,
} as const;
