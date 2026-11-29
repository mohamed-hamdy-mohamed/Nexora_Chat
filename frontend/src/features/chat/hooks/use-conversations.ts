import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { queryKeys } from "@/lib/query-keys";
import { listConversations } from "../api";

export function useConversations() {
  const { data: me } = useMe();
  const userId = me?.id ?? "";

  return useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: ({ signal }) => listConversations(signal),
    enabled: Boolean(me?.id),
    retry: false,
  });
}
