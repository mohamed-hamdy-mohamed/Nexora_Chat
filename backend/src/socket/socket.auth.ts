import { Socket } from "socket.io";
import { verifySocketToken } from "../utils/token.js";

export const socketAuth = (socket: Socket, next: (err?: Error) => void) => {
  try {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string") return next(new Error("Unauthorized"));

    socket.data.userId = verifySocketToken(token).sub;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
};
