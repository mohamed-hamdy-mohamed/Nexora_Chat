import { body, param, query } from "express-validator";

const conversationIdRule = () =>
  param("id").isMongoId().withMessage("Invalid conversation id.");

export const sendMessageValidation = [
  conversationIdRule(),
  body("replyToId").optional().isMongoId().withMessage("Invalid reply id"),

  body("type")
    .optional()
    .isIn(["text", "audio", "image"])
    .withMessage("Invalid message type."),

  body("text")
    .if(body("type").not().isIn(["audio", "image"]))
    .isString()
    .withMessage("Message must be a string.")
    .bail()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage("Message must be between 1 and 2000 characters."),

  body("text")
    .if(body("type").equals("image"))
    .optional()
    .isString()
    .withMessage("Message must be a string.")
    .bail()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Message must not exceed 2000 characters."),
  body("image")
    .if(body("type").equals("image"))
    .isObject()
    .withMessage("Image data is required."),

  body("image.url")
    .if(body("type").equals("image"))
    .isURL({ protocols: ["https"], require_protocol: true })
    .withMessage("Invalid image URL."),

  body("image.publicId")
    .if(body("type").equals("image"))
    .isString()
    .notEmpty()
    .withMessage("Invalid image public ID."),

  body("image.width")
    .if(body("type").equals("image"))
    .isInt({ min: 1, max: 10000 })
    .withMessage("Invalid image width."),

  body("image.height")
    .if(body("type").equals("image"))
    .isInt({ min: 1, max: 10000 })
    .withMessage("Invalid image height."),

  body("audio")
    .if(body("type").equals("audio"))
    .isObject()
    .withMessage("audio must be a string."),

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

export const sendImageValidation = [conversationIdRule()];

export const saveAvatarValidation = [
  body("url")
    .isString()
    .bail()
    .isURL({ protocols: ["https"], require_protocol: true }),
  body("publicId").isString().bail().notEmpty(),
];

export const editMessageValidation = [
  param("id").isMongoId(),
  param("messageId").isMongoId(),
  body("text").isString().bail().trim().isLength({ min: 1, max: 2000 }),
];

export const deleteMessageValidation = [
  param("id").isMongoId(),
  param("messageId").isMongoId(),
  query("scope")
    .isIn(["me", "everyone"])
    .withMessage("Scope must be me or everyone."),
];

export const clearConversationValidation = [
  param("id").isMongoId(),
  body("hide").optional().isBoolean().toBoolean(),
];

export const forwardValidation = [
  param("id").isMongoId(),
  param("messageId").isMongoId(),
  body("targetConversationIds")
    .isArray({ min: 1, max: 5 })
    .withMessage("Choose between 1 and 5 chats."),
  body("targetConversationIds.*").isString().bail().isMongoId(),
];
