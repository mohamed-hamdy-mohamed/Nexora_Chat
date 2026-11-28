import { Server } from "socket.io";

let io: Server | undefined;

export const setIO = (server: Server) => {
  io = server;
};

export const getIO = (): Server => {
  if (!io) throw new Error("Socket.io is not initialized.");
  return io;
};

export const userRoom = (userId: string) => `user:${userId}`;
