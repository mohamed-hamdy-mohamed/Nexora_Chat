import express from "express";

import authValidate from "../middleware/validate.js";
import {
  listMessagesValidation,
  sendAudioValidation,
  sendImageValidation,
  sendMessageValidation,
} from "../validator/message.js";
import {
  createAudioSignature,
  createImageSignature,
  getMessages,
  postMessage,
} from "../controller/message.controller.js";

const router = express.Router({ mergeParams: true });

router.get("/", listMessagesValidation, authValidate, getMessages);

router.post("/", sendMessageValidation, authValidate, postMessage);

// Post Audio
router.post(
  "/audio-signature",
  sendAudioValidation,
  authValidate,
  createAudioSignature,
);

// Post Image
router.post(
  "/image-signature",
  sendImageValidation,
  authValidate,
  createImageSignature,
);

export default router;
