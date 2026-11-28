import { z } from "zod";
import {
  passwordLengthMessage,
  passwordMatchMessage,
  passwordRequiredMessage,
  usernameLengthMessage,
} from "@/features/auth/schemas/messages";

export const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(5, usernameLengthMessage)
    .max(28, usernameLengthMessage),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, passwordRequiredMessage),
    newPassword: z
      .string()
      .min(8, passwordLengthMessage)
      .max(72, passwordLengthMessage),
    confirmPassword: z.string(),
  })
  .superRefine((values, ctx) => {
    if (
      values.currentPassword.length > 0 &&
      values.newPassword.length >= 8 &&
      values.newPassword === values.currentPassword
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Choose a different password.",
      });
    }

    if (values.confirmPassword === values.newPassword) {
      return;
    }

    ctx.addIssue({
      code: "custom",
      path: ["confirmPassword"],
      message: passwordMatchMessage,
    });
  });

export type PasswordFormValues = z.infer<typeof passwordSchema>;
