import type { AuthUser } from "@/features/auth";
import { queryKeys } from "@/lib/query-keys";
import { setAnotherUserAvatar } from "../../lib/conversation-cache";
import type { RealtimeContext } from "../register-handlers";

type UserUpdatedPayload = {
  userId: string;
  avatarUrl: string | null;
};

export function createUserUpdatedHandler({
  queryClient,
  userId: currentUserId,
}: RealtimeContext) {
  return ({ userId, avatarUrl }: UserUpdatedPayload) => {
    if (typeof userId !== "string") return;

    const nextAvatar =
      typeof avatarUrl === "string" && avatarUrl.trim()
        ? avatarUrl
        : avatarUrl === null
          ? null
          : undefined;
    if (nextAvatar === undefined) return;

    if (userId === currentUserId) {
      queryClient.setQueryData<AuthUser | null>(queryKeys.me, (current) =>
        current ? { ...current, avatarUrl: nextAvatar } : current,
      );
    }

    setAnotherUserAvatar(queryClient, currentUserId, userId, nextAvatar);
  };
}
