import { io, type Socket } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5000";

const socket: Socket = io(SOCKET_URL, {
  withCredentials: true,
  autoConnect: false,
});

export function connectSocket(): Socket {
  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket(): void {
  socket.disconnect();
}
