import express from "express";

import authValidate from "../middleware/validate.js";
import {
  deleteMessageValidation,
  editMessageValidation,
  listMessagesValidation,
  sendAudioValidation,
  sendImageValidation,
  sendMessageValidation,
} from "../validator/message.js";
import {
  createAudioSignature,
  createImageSignature,
  getMessages,
  patchMessage,
  postMessage,
  removeMessage,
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

router.patch("/:messageId", editMessageValidation, authValidate, patchMessage);
router.delete(
  "/:messageId",
  deleteMessageValidation,
  authValidate,
  removeMessage,
);

export default router;
