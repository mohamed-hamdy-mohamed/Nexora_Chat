import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getConversation } from "../api";

export function useConversation(conversationId?: string) {
  return useQuery({
    queryKey: queryKeys.conversation(conversationId ?? ""),
    queryFn: ({ signal }) => getConversation(conversationId as string, signal),
    enabled: Boolean(conversationId),
    retry: false,
  });
}
