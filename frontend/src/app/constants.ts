export const appConfig = {
  name: "Nexora",
} as const;

export const paths = {
  home: "/",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  settings: "/settings",
} as const;

export type AppPath = (typeof paths)[keyof typeof paths];
