import { io, type Socket } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5000";

const socket: Socket = io(SOCKET_URL, {
  withCredentials: true,
  autoConnect: false,
});

let socketUserId: string | undefined;

export function connectSocket(userId?: string): Socket {
  const switchingUser = Boolean(
    userId && socketUserId && socketUserId !== userId,
  );
  if (switchingUser) {
    disconnectSocket();
  }
  if (userId) {
    socketUserId = userId;
  }
  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket(): void {
  socketUserId = undefined;
  socket.disconnect();
}
