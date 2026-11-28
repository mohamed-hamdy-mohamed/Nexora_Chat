import express from "express";

import authValidate from "../middleware/validate.js";
import {
  listMessagesValidation,
  markReadValidation,
  sendMessageValidation,
} from "../validator/message.js";
import {
  getMessages,
  markConversationRead,
  postMessage,
} from "../controller/message.controller.js";

const router = express.Router({ mergeParams: true });

router.get("/", listMessagesValidation, authValidate, getMessages);

router.post("/", sendMessageValidation, authValidate, postMessage);

export default router;
