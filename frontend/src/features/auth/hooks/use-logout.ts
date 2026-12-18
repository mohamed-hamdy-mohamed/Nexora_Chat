import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { paths } from "@/app/constants";
import { clearUserQueries } from "@/app/query-client";
import { resetChatSession } from "@/features/chat/realtime/reset-session";
import { disablePushNotifications } from "@/features/notifications/use-push-notifications";
import { disconnectSocket } from "@/shared/socket/socket";
import { queryKeys } from "@/lib/query-keys";
import { logout } from "../api";

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await disablePushNotifications();
      await logout();
    },
    onSuccess: () => {
      void queryClient.cancelQueries({ queryKey: queryKeys.me });
      clearUserQueries(queryClient);
      resetChatSession();
      disconnectSocket();
      queryClient.setQueryData(queryKeys.me, null);
      navigate(paths.login, { replace: true });
    },
  });
}
