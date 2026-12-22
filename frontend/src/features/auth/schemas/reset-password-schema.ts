import { z } from "zod";
import { passwordLengthMessage, passwordMatchMessage } from "./messages";

export const resetPasswordSchema = z
  .object({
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

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
