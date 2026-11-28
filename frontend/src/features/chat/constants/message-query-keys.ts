export const messageQueryKeys = {
  conversation: (conversationId: string) =>
    ["messages", "conversation", conversationId] as const,
};
