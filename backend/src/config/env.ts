import "dotenv/config";

const EMAIL_PROVIDERS = ["mailjet", "smtp2go", "brevo", "resend"] as const;

const required = (name: string): string => {
  const value = process.env[name];

  if (!value) throw new Error(`Missing env variable: ${name}`);
  return value;
};

export const env = {
  EMAIL_PROVIDER: (process.env.EMAIL_PROVIDER ??
    "brevo") as (typeof EMAIL_PROVIDERS)[number],

  CLIENT_URL: required("CLIENT_URL"),
  ACCESS_SECRET: required("ACCESS_TOKEN_SECRET"),
  REFRESH_SECRET: required("REFRESH_TOKEN_SECRET"),
  SOCKET_SECRET: required("SOCKET_TOKEN_SECRET"),
  ACCESS_TTL_SEC: 15 * 60, // 15 Min
  REFRESH_TTL_SEC: 30 * 24 * 60 * 60, // 30 Days
  CLOUDINARY_CLOUD_NAME: required("CLOUDINARY_CLOUD_NAME"),
  CLOUDINARY_API_KEY: required("CLOUDINARY_API_KEY"),
  CLOUDINARY_API_SECRET: required("CLOUDINARY_API_SECRET"),
  TURN_USERNAME: required("TURN_USERNAME"),
  TURN_CREDENTIAL: required("TURN_CREDENTIAL"),
  ICE_SERVERS_URL: required("ICE_SERVERS_URL"),

  // BREVO_API_KEY: process.env.BREVO_API_KEY ?? "",
  EMAIL_FROM: process.env.EMAIL_FROM ?? "nexorachat0@gmail.com",

  MAILJET_API_KEY: process.env.MAILJET_API_KEY ?? "",
  MAILJET_SECRET_KEY: process.env.MAILJET_SECRET_KEY ?? "",

  VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY ?? "",
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY ?? "",
  VAPID_SUBJECT: process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",

  REQUIRE_EMAIL_VERIFICATION:
    process.env.REQUIRE_EMAIL_VERIFICATION !== "false",

  isProd: process.env.NODE_ENV === "production",
};
