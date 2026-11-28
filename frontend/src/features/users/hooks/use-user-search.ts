import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { searchUsers } from "../api";
import { isUserSearchQuery } from "../constants";

export function useUserSearch(q: string) {
  const term = q.trim();

  return useQuery({
    queryKey: queryKeys.userSearch(term),
    queryFn: ({ signal }) => searchUsers(term, signal),
    enabled: isUserSearchQuery(term),
    placeholderData: keepPreviousData,
    retry: false,
  });
}
