import { Request } from "express";
import rateLimit, { ipKeyGenerator, type Options } from "express-rate-limit";

const make = (
  windowMs: number,
  limit: number,
  message: string,
  extra: Partial<Options> = {},
) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
    ...extra,
  });

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

const userKey = (req: Request) => req.user!.id ?? ipKeyGenerator(req.ip ?? "");

const emailKey = (req: Request) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  return email || ipKeyGenerator(req.ip ?? "");
};

const tooMany = "Too many attempts. Please try again later.";

// General On All Api
export const apiLimiter = make(
  5 * MIN,
  300,
  "Too many requests. Please slow down.",
);

// auth
export const signupLimiter = make(HOUR, 10, tooMany);
export const loginLimiter = make(15 * MIN, 30, tooMany, {
  skipSuccessfulRequests: true,
});
export const loginByEmailLimiter = make(15 * MIN, 5, tooMany, {
  skipSuccessfulRequests: true,
  keyGenerator: emailKey,
});
export const forgotPasswordLimiter = make(HOUR, 5, tooMany);
export const forgotByEmailLimiter = make(HOUR, 3, tooMany, {
  keyGenerator: emailKey,
});
export const resendVerificationLimiter = make(HOUR, 10, tooMany);
export const resendByEmailLimiter = make(HOUR, 3, tooMany, {
  keyGenerator: emailKey,
});
export const verifyEmailLimiter = make(HOUR, 30, tooMany);
export const refreshLimiter = make(MIN, 30, tooMany);

// after isAuth (depend on req.user)

export const changePasswordLimiter = make(15 * MIN, 5, tooMany, {
  keyGenerator: userKey,
});
export const searchLimiter = make(MIN, 60, "Too many searches. Slow down.", {
  keyGenerator: userKey,
});
export const uploadSignatureLimiter = make(10 * MIN, 30, tooMany, {
  keyGenerator: userKey,
});
export const sendMessageLimiter = make(
  MIN,
  60,
  "You are sending messages too fast.",
  { keyGenerator: userKey },
);
export const forwardLimiter = make(MIN, 10, tooMany, { keyGenerator: userKey });
export const pushSubscribeLimiter = make(HOUR, 20, tooMany, {
  keyGenerator: userKey,
});

export const commandLimiter = make(MIN, 20, "Too many commands. Slow down.", {
  keyGenerator: userKey,
});
