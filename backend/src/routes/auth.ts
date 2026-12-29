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
import {
  changePasswordLimiter,
  forgotPasswordLimiter,
  loginLimiter,
  refreshLimiter,
  resendVerificationLimiter,
  signupLimiter,
  verifyEmailLimiter,
} from "../middleware/rate-limit.js";

const router = express.Router();

router.post("/signup", signupLimiter, signupValidation, authValidate, signup);

router.post("/login", loginLimiter, loginValidation, authValidate, login);

router.post("/refresh", refreshLimiter, refresh);

router.get("/me", isAuth, me);

router.get("/socket-token", isAuth, socketToken);

router.post("/logout", logout);

router.post("/logout-all", isAuth, logoutAll);

router.post(
  "/forgetPassword",
  forgotPasswordLimiter,
  forgetPasswordValidation,
  authValidate,
  forgetPassword,
);

router.post(
  "/resetPassword",
  verifyEmailLimiter,
  resetPasswordValidation,
  authValidate,
  resetPassword,
);
router.post(
  "/changePassword",
  changePasswordLimiter,
  isAuth,
  changePasswordValidation,
  authValidate,
  updatePassword,
);

router.post("/verify-email", verifyEmailRules, authValidate, verifyEmail);
router.post(
  "/resend-verification",
  resendVerificationLimiter,
  resendVerificationRules,
  authValidate,
  resendVerificationEmail,
);

export default router;
