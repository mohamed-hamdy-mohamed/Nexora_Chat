import { setAnotherUserPresence } from "../../lib/conversation-cache";
import type { RealtimeContext } from "../register-handlers";

type PresenceUpdatePayload = {
  userId: string;
  online: boolean;
};

export function createPresenceUpdateHandler({ queryClient }: RealtimeContext) {
  return ({ userId, online }: PresenceUpdatePayload) => {
    setAnotherUserPresence(queryClient, userId, online);
  };
}
