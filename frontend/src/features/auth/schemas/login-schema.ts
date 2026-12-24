import { z } from "zod";
import { emailSchema } from "./fields";
import { passwordRequiredMessage } from "./messages";

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, passwordRequiredMessage),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
