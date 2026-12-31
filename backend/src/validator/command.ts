import { body, param } from "express-validator";

export const commandRules = [
  param("id").isMongoId(),
  body("input").isString().trim().isLength({ min: 2, max: 500 }),
];
