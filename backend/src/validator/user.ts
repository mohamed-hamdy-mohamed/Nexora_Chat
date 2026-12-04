import { query } from "express-validator";

export const searchUserValidation = [
  query("q")
    .isString()
    .withMessage("Search query must be a string.")
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Search query must be between 2 and 50 characters."),
];




