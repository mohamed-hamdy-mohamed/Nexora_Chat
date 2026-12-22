import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearUserQueries } from "@/app/query-client";
import { resetChatSession } from "@/features/chat/realtime/reset-session";
import { disconnectSocket } from "@/shared/socket/socket";
import { queryKeys } from "@/lib/query-keys";
import { resetPassword } from "../api";

export function useResetPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resetPassword,
    onSuccess: () => {
      void queryClient.cancelQueries({ queryKey: queryKeys.me });
      clearUserQueries(queryClient);
      resetChatSession();
      disconnectSocket();
      queryClient.setQueryData(queryKeys.me, null);
    },
  });
}
