import { userSearchDebounceMs, isUserSearchQuery } from "../constants";
import { useDebouncedValue } from "./use-debounced-value";

export function useDebouncedUserSearchQuery(value: string) {
  const query = value.trim();
  const debouncedQuery = useDebouncedValue(query, userSearchDebounceMs);

  return {
    query,
    debouncedQuery,
    isQueryValid: isUserSearchQuery(query),
    isDebouncedQueryValid: isUserSearchQuery(debouncedQuery),
  };
}
