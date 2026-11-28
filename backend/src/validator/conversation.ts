import { body, param } from "express-validator";

export const directConversationValidation = [
  body("userId")
    .isString()
    .withMessage("User id must be a string.")
    .bail()
    .isMongoId()
    .withMessage("Invalid user id."),
];

export const conversationIdValidation = [
  param("id").isMongoId().withMessage("Invalid conversation id."),
];
// Create Group Validation
export const createGroupValidation = [
  body("name")
    .isString()
    .withMessage("Group name must be a string.")
    .bail()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("Group name must be between 1 and 50 characters."),

  body("memberIds")
    .isArray({ min: 1, max: 49 })
    .withMessage("Choose between 1 and 49 members."),

  body("memberIds.*")
    .isString()
    .bail()
    .isMongoId()
    .withMessage("Invalid member id."),
];
