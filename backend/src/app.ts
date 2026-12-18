import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import conversationRoutes from "./routes/conversation.js";
import callRoutes from "./routes/call.js";
import pushRoutes from "./routes/push.js";

import cookieParser from "cookie-parser";
import { errorHandler, notFound } from "./middleware/errorhandler.js";

const app = express();
console.log("Allowed Origin:", process.env.CLIENT_URL);
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

// used by the keep-alive ping (free Render instances sleep)
app.get("/health", (_req, res) => res.status(200).send("ok"));

// never let a proxy cache personalized API responses
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/calls", callRoutes);
app.use("/api/push", pushRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
