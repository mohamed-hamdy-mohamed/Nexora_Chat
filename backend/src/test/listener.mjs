import { io } from "socket.io-client";

const s = io("http://localhost:5000", {
  extraHeaders: {
    cookie: `accessToken=${process.argv[2]}`,
  },
});

s.on("connect", () => console.log("listener connected"));

s.on("presence:update", (p) => console.log("presence:", p));

s.on("connect_error", (err) => console.log("Connection error:", err.message));
