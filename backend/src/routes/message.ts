import express from "express";

import authValidate from "../middleware/validate.js";
import {
  listMessagesValidation,
  sendAudioValidation,
  sendMessageValidation,
} from "../validator/message.js";
import {
  createAudioSignature,
  getMessages,
  postMessage,
} from "../controller/message.controller.js";

const router = express.Router({ mergeParams: true });

router.get("/", listMessagesValidation, authValidate, getMessages);

router.post("/", sendMessageValidation, authValidate, postMessage);

router.post(
  "/audio-signature",
  sendAudioValidation,
  authValidate,
  createAudioSignature,
);

export default router;
