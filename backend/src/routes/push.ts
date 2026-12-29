import express from "express";
const router = express.Router();

import isAuth from "../middleware/auth.middleware.js";
import {
  publicKey,
  subscribe,
  unsubscribe,
} from "../controller/push.controller.js";
import {
  pushSubscriptionValidation,
  pushUnsubscribeValidation,
} from "../validator/push.js";
import authValidate from "../middleware/validate.js";
import { pushSubscribeLimiter } from "../middleware/rate-limit.js";

// routes/push.ts
router.use(isAuth);
router.get("/public-key", publicKey);
router.post(
  "/subscribe",
  pushSubscribeLimiter,
  pushSubscriptionValidation,
  authValidate,
  subscribe,
);
router.delete(
  "/subscribe",
  pushUnsubscribeValidation,
  authValidate,
  unsubscribe,
);

export default router;
