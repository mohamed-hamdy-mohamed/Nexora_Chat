import { useEffect } from "react";
import { useMe } from "@/features/auth";
import { useRealtime } from "@/features/chat/realtime/use-realtime";
import { refreshSession } from "@/lib/api-client";
import { connectSocket, disconnectSocket } from "./socket";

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
    let refreshing = false;
    let disposed = false;

    const handleConnect = () => {
      refreshing = false;
    };

    const handleConnectError = (error: Error) => {
      if (disposed || refreshing || error.message !== "Unauthorized") return;
      refreshing = true;
      socket.disconnect();
      void refreshSession()
        .then(() => {
          if (disposed) return;
          socket.connect();
        })
        .catch(() => {
          // Failed refresh runs the session-expired handler, which logs out.
        });
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleConnectError);

    return () => {
      disposed = true;
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);
      disconnectSocket();
    };
  }, [userId]);

  return null;
}
