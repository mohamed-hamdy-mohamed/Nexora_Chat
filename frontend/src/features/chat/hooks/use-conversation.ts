import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { queryKeys } from "@/lib/query-keys";
import { getConversation } from "../api";

export function useConversation(conversationId?: string) {
  const { data: me } = useMe();
  const userId = me?.id ?? "";

  return useQuery({
    queryKey: queryKeys.conversation(userId, conversationId ?? ""),
    queryFn: ({ signal }) => getConversation(conversationId as string, signal),
    enabled: Boolean(me?.id && conversationId),
    retry: false,
  });
}
