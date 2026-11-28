import { z } from "zod";
import { emailSchema } from "./fields";
import {
  passwordLengthMessage,
  passwordMatchMessage,
  usernameLengthMessage,
} from "./messages";

export const signupSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(5, usernameLengthMessage)
      .max(28, usernameLengthMessage),
    email: emailSchema,
    password: z
      .string()
      .min(8, passwordLengthMessage)
      .max(72, passwordLengthMessage),
    confirmPassword: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.confirmPassword === values.password) {
      return;
    }

    ctx.addIssue({
      code: "custom",
      path: ["confirmPassword"],
      message: passwordMatchMessage,
    });
  });

export type SignupFormValues = z.infer<typeof signupSchema>;
