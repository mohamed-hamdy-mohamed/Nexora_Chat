import { body, param } from "express-validator";

export const idRule = (name: string) =>
  param(name).isMongoId().withMessage(`Invalid ${name}.`);

export const groupIdValidation = [idRule("id")];
export const memberParamsValidation = [idRule("id"), idRule("userId")];

export const addMembersValidation = [
  idRule("id"),
  body("userIds")
    .isArray({ min: 1, max: 49 })
    .withMessage("Choose between 1 and 49 users."),

  body("userIds.*")
    .isString()
    .bail()
    .isMongoId()
    .withMessage("Invalid user id."),
];

export const setRoleValidation = [
  idRule("id"),
  idRule("userId"),
  body("role")
    .isString()
    .bail()
    .isIn(["member", "admin"])
    .withMessage("Role must be admin or member."),
];

export const renameGroupValidation = [
  idRule("id"),
  body("name")
    .isString()
    .withMessage("Group name must be a string.")
    .bail()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("Group name must be between 1 and 50 characters."),
];
