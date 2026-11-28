import { parseCookie } from "cookie";
import { Socket } from "socket.io";
import { verifyAccessToken } from "../utils/token.js";

export const socketAuth = (socket: Socket, next: (err?: Error) => void) => {
  try {
    const cookies = parseCookie(socket.handshake.headers.cookie ?? "");
    const token = cookies.accessToken;

    if (!token) return next(new Error("Unauthorized"));

    const payload = verifyAccessToken(token);
    socket.data.userId = payload.sub;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
};
