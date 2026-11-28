import { z } from "zod";
import { emailMessage } from "./messages";

/** Same trim-then-email order as the backend email rule. */
export const emailSchema = z.string().trim().email(emailMessage);
