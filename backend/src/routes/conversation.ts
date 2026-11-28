import express from "express";
import isAuth from "../middleware/auth.middleware.js";
import authValidate from "../middleware/validate.js";
import messageRoutes from "./message.js";

import {
  conversationIdValidation,
  createGroupValidation,
  directConversationValidation,
} from "../validator/conversation.js";
import {
  createGroupConversation,
  getAllConversations,
  getConversation,
  startDirectConversation,
} from "../controller/conversation.controller.js";
import { markReadValidation } from "../validator/message.js";
import { markConversationRead } from "../controller/message.controller.js";

const router = express.Router();
router.use(isAuth);

router.use("/:id/messages", messageRoutes);

router.post(
  "/direct",
  directConversationValidation,
  authValidate,
  startDirectConversation,
);

// Get All Conversation
router.get("/", getAllConversations);

// Get Single Conversation
router.get("/:id", conversationIdValidation, authValidate, getConversation);

// Post Create Group Conversation
router.post(
  "/group",
  createGroupValidation,
  authValidate,
  createGroupConversation,
);

// Post Read Message
router.post(
  "/:id/read",
  markReadValidation,
  authValidate,
  markConversationRead,
);

export default router;
