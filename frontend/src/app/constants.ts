export const appConfig = {
  name: "Nexora",
} as const;

export const paths = {
  home: "/",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  settings: "/settings",
} as const;

export type AppPath = (typeof paths)[keyof typeof paths];
