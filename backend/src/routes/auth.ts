import express from "express";

import {
  forgetPassword,
  login,
  logout,
  logoutAll,
  me,
  refresh,
  resendVerificationEmail,
  resetPassword,
  signup,
  socketToken,
  updatePassword,
  verifyEmail,
} from "../controller/auth.controller.js";
import {
  changePasswordValidation,
  forgetPasswordValidation,
  loginValidation,
  resendVerificationRules,
  resetPasswordValidation,
  signupValidation,
  verifyEmailRules,
} from "../validator/auth.js";
import authValidate from "../middleware/validate.js";
import isAuth from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signupValidation, authValidate, signup);

router.post("/login", loginValidation, authValidate, login);

router.post("/refresh", refresh);

router.get("/me", isAuth, me);

router.get("/socket-token", isAuth, socketToken);

router.post("/logout", logout);

router.post("/logout-all", isAuth, logoutAll);

router.post(
  "/forgetPassword",
  forgetPasswordValidation,
  authValidate,
  forgetPassword,
);

router.post(
  "/resetPassword",
  resetPasswordValidation,
  authValidate,
  resetPassword,
);
router.post(
  "/changePassword",
  isAuth,
  changePasswordValidation,
  authValidate,
  updatePassword,
);

router.post("/verify-email", verifyEmailRules, authValidate, verifyEmail);
router.post(
  "/resend-verification",
  resendVerificationRules,
  authValidate,
  resendVerificationEmail,
);

export default router;
