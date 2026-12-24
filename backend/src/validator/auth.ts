import { body } from "express-validator";

// Username Validation
const usernameRule = () =>
  body("username")
    .isString()
    .withMessage("Username must be a string.")
    .bail()
    .trim()
    .isLength({ min: 5, max: 28 })
    .withMessage("Username must be between 5 and 28 characters.");

// Email Validation
const emailRule = () =>
  body("email")
    .isString()
    .withMessage("Email must be a string.")
    .bail()
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email.")
    .normalizeEmail({ gmail_remove_dots: false });

// Password Validation
const passwordRule = () =>
  body("password")
    .isString()
    .withMessage("Password must be a string.")
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage("Password must be 8 to 72 characters long.");

// Confirm Password Validation
const confirmRule = () =>
  body("confirmPassword")
    .isString()
    .withMessage("Confirm password must be a string.")
    .bail()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords have to match!");
      }

      return true;
    });

export const signupValidation = [
  usernameRule(),
  emailRule(),
  passwordRule(),
  confirmRule(),
];

export const loginValidation = [
  emailRule(),
  body("password")
    .isString()
    .withMessage("Password must be a string.")
    .bail()
    .notEmpty()
    .withMessage("Password is required."),
  body("remember").optional().isBoolean().toBoolean(),
];

export const forgetPasswordValidation = [emailRule()];

export const resetPasswordValidation = [
  body("token")
    .isString()
    .withMessage("Token must be a string.")
    .bail()
    .isHexadecimal()
    .withMessage("Invalid reset link.")
    .bail()
    .isLength({ min: 64, max: 64 })
    .withMessage("Invalid reset link."),
  passwordRule(),
  confirmRule(),
];

export const changePasswordValidation = [
  body("currentPassword")
    .isString()
    .withMessage("Current password must be a string.")
    .bail()
    .notEmpty()
    .withMessage("Current password is required."),

  body("newPassword")
    .isString()
    .withMessage("New password must be a string.")
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage("Password must be 8 to 72 characters long."),

  body("confirmPassword")
    .isString()
    .withMessage("Confirm password must be a string.")
    .bail()
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error("Passwords have to match!");
      }
      return true;
    }),
];

export const verifyEmailRules = [
  body("token").isString().isHexadecimal().isLength({ min: 64, max: 64 }),
];
export const resendVerificationRules = [
  body("email").isEmail().normalizeEmail(),
];
