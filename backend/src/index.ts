import "dotenv/config";

import app from "./app.js";
import { createServer } from "node:http";
import connectDB from "./config/db.js";
import { initSocket } from "./socket/socket.js";
import { env } from "./config/env.js";

console.log(
  `[config] verification=${env.REQUIRE_EMAIL_VERIFICATION} clientUrl=${env.CLIENT_URL} from=${env.EMAIL_FROM} mailjetKeys=${Boolean(env.MAILJET_API_KEY)}/${Boolean(env.MAILJET_SECRET_KEY)}`,
);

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
