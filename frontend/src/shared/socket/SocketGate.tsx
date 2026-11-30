import { useEffect } from "react";
import { useMe } from "@/features/auth";
import { useRealtime } from "@/features/chat/realtime/use-realtime";
import { connectSocket, disconnectSocket } from "./socket";

const maxUnauthorizedRetries = 3;
const unauthorizedRetryDelayMs = 2000;

export function SocketGate() {
  const { data: me } = useMe();
  const userId = me?.id;

  useRealtime();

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
