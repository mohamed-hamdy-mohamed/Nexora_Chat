import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import conversationRoutes from "./routes/conversation.js";
import commandRoutes from "./routes/command.js";
import callRoutes from "./routes/call.js";
import pushRoutes from "./routes/push.js";
import "./commands/index.js";

import cookieParser from "cookie-parser";
import { errorHandler, notFound } from "./middleware/errorhandler.js";
import helmet from "helmet";
import { apiLimiter } from "./middleware/rate-limit.js";

const app = express();
console.log("Allowed Origin:", process.env.CLIENT_URL);
app.set("trust proxy", 2);

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
    exposedHeaders: ["Retry-After"],
  }),
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// used by the keep-alive ping (free Render instances sleep)
app.get("/health", (_req, res) => res.status(200).send("ok"));
app.get("/api", apiLimiter);

// never let a proxy cache personalized API responses
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/commands", commandRoutes);
app.use("/api/calls", callRoutes);
app.use("/api/push", pushRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
