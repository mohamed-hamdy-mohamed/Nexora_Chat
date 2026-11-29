export const messageQueryKeys = {
  conversation: (userId: string, conversationId: string) =>
    ["messages", userId, conversationId] as const,
};
