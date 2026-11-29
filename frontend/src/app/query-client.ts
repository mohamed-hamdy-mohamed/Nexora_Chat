import { QueryClient, type Query } from "@tanstack/react-query";

const isAuthQuery = (query: Query) => query.queryKey[0] === "auth";

/** Drops cached chats, messages, and search results for the previous account. */
export function clearUserQueries(client: QueryClient) {
  void client.cancelQueries({ predicate: (query) => !isAuthQuery(query) });
  client.removeQueries({ predicate: (query) => !isAuthQuery(query) });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
    mutations: {
      retry: 0,
    },
  },
});
