import { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { socketAuth } from "./socket.auth.js";
import { setIO, userRoom } from "./io.js";
import { getContactIds } from "../services/membership.service.js";
import {
  isOnline,
  userConnected,
  userDisconnected,
} from "../services/presence.service.js";
import { registerTypingHandlers } from "./typing.js";
import { registerCallHandlers } from "./call.js";
import { createEventLimiter } from "../utils/eventLimiter.js";

const broadcastPresence = async (
  io: Server,
  userId: string,
  online: boolean,
) => {
  try {
    const contactIds = await getContactIds(userId);
    if (contactIds.length === 0) return;

    io.to(contactIds.map((id) => userRoom(id))).emit("presence:update", {
      userId,
      online,
    });
  } catch (error: any) {
    console.error("Could not broadcast presence:", error.message);
  }
};

export const initSocket = (httpServer: HttpServer) => {
  const socketServer = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });
  setIO(socketServer);

  socketServer.use(socketAuth);

  // Connected Socket

  socketServer.on("connection", (socket) => {
    const userId: string = socket.data.userId;
    const allowVisibility = createEventLimiter(30, 60_000);

    // App Visibility

    socket.data.visible = false;

    socket.on("app:visibility", (visible: unknown) => {
      if (!allowVisibility()) return;
      socket.data.visible = visible === true;
    });

    void socket.join(userRoom(userId));

    if (userConnected(userId)) {
      void broadcastPresence(socketServer, userId, true);
    }
    registerTypingHandlers(socket);
    registerCallHandlers(socket);
    console.log("Socket connected:", socket.id, "user:", userId);

    // DisConnected Socket
    socket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", socket.id, reason);
      if (!userDisconnected(userId)) return;

      setTimeout(() => {
        if (!isOnline(userId)) {
          void broadcastPresence(socketServer, userId, false);
        }
      }, 3000);
    });
  });

  return socketServer;
};
