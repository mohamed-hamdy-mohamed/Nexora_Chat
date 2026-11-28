import { apiClient } from "@/lib/api-client";
import type { UserSearchResponse } from "../types";

export async function searchUsers(
  q: string,
  signal?: AbortSignal,
): Promise<UserSearchResponse> {
  const { data } = await apiClient.get<UserSearchResponse>("/users/search", {
    params: { q },
    signal,
  });

  return data;
}
