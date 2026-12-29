import express from "express";
import isAuth from "../middleware/auth.middleware.js";
import authValidate from "../middleware/validate.js";
import {
  createUserAvatar,
  removeAvatar,
  saveAvatar,
  search,
} from "../controller/user.controller.js";
import { searchUserValidation } from "../validator/user.js";
import { saveAvatarValidation } from "../validator/message.js";
import {
  searchLimiter,
  uploadSignatureLimiter,
} from "../middleware/rate-limit.js";

const router = express.Router();

router.use(isAuth);
// Search User
router.get(
  "/search",
  searchLimiter,
  searchUserValidation,
  authValidate,
  search,
);

// Post User Avatar
router.post("/me/avatar-signature", uploadSignatureLimiter, createUserAvatar);

// Change User Avatar
router.put("/me/avatar", saveAvatarValidation, authValidate, saveAvatar);

// Remove User Avatar
router.delete("/me/avatar", removeAvatar);

export default router;
