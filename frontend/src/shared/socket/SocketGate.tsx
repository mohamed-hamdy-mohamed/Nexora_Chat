import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/features/auth";
import { useRealtime } from "@/features/chat/realtime/use-realtime";
import { isRefreshInFlight } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import { connectSocket, disconnectSocket } from "./socket";

const maxUnauthorizedRetries = 3;
const unauthorizedRetryDelayMs = 2000;

export function SocketGate() {
  const { data: me } = useMe();
  const userId = me?.id;
  const queryClient = useQueryClient();

  useRealtime();

  useEffect(() => {
    const resume = () => {
      if (isRefreshInFlight()) return;
      void queryClient.refetchQueries(
        { queryKey: queryKeys.me },
        { cancelRefetch: false },
      );
      if (userId) {
        connectSocket(userId);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        resume();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", resume);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", resume);
    };
  }, [queryClient, userId]);

  useEffect(() => {
    if (!userId) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket(userId);
    let unauthorizedAttempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const handleConnect = () => {
      unauthorizedAttempts = 0;
      clearTimeout(retryTimer);
    };

    const handleConnectError = (error: Error) => {
      if (disposed || error.message !== "Unauthorized") return;
      if (unauthorizedAttempts >= maxUnauthorizedRetries) return;

      unauthorizedAttempts += 1;
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => {
        if (disposed) return;
        socket.connect();
      }, unauthorizedRetryDelayMs);
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleConnectError);

    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);
      disconnectSocket();
    };
  }, [userId]);

  return null;
}
