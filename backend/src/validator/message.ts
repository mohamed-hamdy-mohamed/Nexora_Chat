import { body, param, query } from "express-validator";

const conversationIdRule = () =>
  param("id").isMongoId().withMessage("Invalid conversation id.");

export const sendMessageValidation = [
  conversationIdRule(),
  body("text")
    .isString()
    .withMessage("Message must be a string.")
    .bail()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage("Message must be between 1 and 2000 characters."),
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
