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
  CLOUDINARY_CLOUD_NAME: required("CLOUDINARY_CLOUD_NAME"),
  CLOUDINARY_API_KEY: required("CLOUDINARY_API_KEY"),
  CLOUDINARY_API_SECRET: required("CLOUDINARY_API_SECRET"),
  TURN_USERNAME: required("TURN_USERNAME"),
  TURN_CREDENTIAL: required("TURN_CREDENTIAL"),
  ICE_SERVERS_URL: required("ICE_SERVERS_URL"),
  isProd: process.env.NODE_ENV === "production",
};
