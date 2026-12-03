import { body, param, query } from "express-validator";

const conversationIdRule = () =>
  param("id").isMongoId().withMessage("Invalid conversation id.");

export const sendMessageValidation = [
  conversationIdRule(),

  body("type")
    .optional()
    .isIn(["text", "audio"])
    .withMessage("Invalid message type."),

  body("text")
    .if(body("type").not().equals("audio"))
    .isString()
    .withMessage("Message must be a string.")
    .bail()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage("Message must be between 1 and 2000 characters."),

  body("audio")
    .if(body("type").equals("audio"))
    .isObject()
    .withMessage("Audio data is required."),

  body("audio.url")
    .if(body("type").equals("audio"))
    .isURL({ protocols: ["https"], require_protocol: true })
    .withMessage("Invalid audio URL.")
    .bail(),

  body("audio.publicId")
    .if(body("type").equals("audio"))
    .isString()
    .notEmpty()
    .withMessage("Invalid audio public ID."),

  body("audio.durationSec")
    .if(body("type").equals("audio"))
    .isFloat({ min: 0.5, max: 300 })
    .withMessage("Audio duration must be between 0.5 and 300 seconds."),
];

export const listMessagesValidation = [
  conversationIdRule(),
  query("before").optional().isMongoId().withMessage("Invalid cursor."),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50.")
    .toInt(),
];

export const markReadValidation = [
  conversationIdRule(),
  body("messageId")
    .isString()
    .withMessage("Message id must be a string.")
    .bail()
    .isMongoId()
    .withMessage("Invalid message id."),
];

export const sendAudioValidation = [conversationIdRule()];
