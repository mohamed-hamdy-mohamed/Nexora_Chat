import { body } from "express-validator";

// validator/push.ts
export const pushSubscriptionValidation = [
  body("endpoint")
    .isString()
    .bail()
    .isURL({ protocols: ["https"], require_protocol: true }),
  body("keys.p256dh").isString().notEmpty(),
  body("keys.auth").isString().notEmpty(),
];
export const pushUnsubscribeValidation = [
  body("endpoint").isString().notEmpty(),
];
