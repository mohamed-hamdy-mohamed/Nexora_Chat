import express from "express";

import {
  forgetPassword,
  login,
  logout,
  logoutAll,
  me,
  refresh,
  resetPassword,
  signup,
  socketToken,
} from "../controller/auth.controller.js";
import {
  forgetPasswordValidation,
  loginValidation,
  resetPasswordValidation,
  signupValidation,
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

export default router;
