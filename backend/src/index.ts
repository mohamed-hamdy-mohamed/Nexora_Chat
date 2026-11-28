import "dotenv/config";

import app from "./app.js";
import { createServer } from "node:http";
import connectDB from "./config/db.js";
import { initSocket } from "./socket/socket.js";

const server = createServer(app);
initSocket(server);
const { MONGODB_URL, CLIENT_URL, PORT = 5000 } = process.env;

const startServer = async () => {
  if (!MONGODB_URL) {
    throw new Error("MONGODB_URL is not defined in environment variables.");
  }
  await connectDB(MONGODB_URL);
  server.listen(PORT, () => {
    console.log(`Backend listening on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
