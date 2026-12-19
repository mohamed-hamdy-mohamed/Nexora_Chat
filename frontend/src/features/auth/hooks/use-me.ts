import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { restoreSession } from "../api";

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => restoreSession(signal),
    retry: false,
    staleTime: Infinity,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => (query.state.status === "error" ? 5_000 : false),
  });
}
