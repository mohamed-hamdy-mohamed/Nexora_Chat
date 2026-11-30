import "dotenv/config";

const required = (name: string): string => {
  const value = process.env[name];

  if (!value) throw new Error(`Missing env variable: ${name}`);
  return value;
};

export const env = {
  ACCESS_SECRET: required("ACCESS_TOKEN_SECRET"),
  REFRESH_SECRET: required("REFRESH_TOKEN_SECRET"),
  SOCKET_SECRET: required("SOCKET_TOKEN_SECRET"),
  ACCESS_TTL_SEC: 15 * 60, // 15 Min
  REFRESH_TTL_SEC: 7 * 24 * 60 * 60, // 7 Days
  isProd: process.env.NODE_ENV === "production",
};
