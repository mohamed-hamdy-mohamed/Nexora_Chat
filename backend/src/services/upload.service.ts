import crypto from "node:crypto";
import { env } from "../config/env.js";

type UploadParams = Record<string, string | number | boolean>;

// Cloudinary signs the sorted "key=value" pairs joined with "&", followed by the API secret (SHA-1).

const sign = (params: UploadParams) => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(toSign + env.CLOUDINARY_API_SECRET)
    .digest("hex");
};

export const createUploadSignature = async (
  resourceType: "image" | "video",
  params: UploadParams,
) => {
  const signedParams = { ...params, timestamp: Math.floor(Date.now() / 1000) };

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    resourceType,
    params: signedParams,
    signature: sign(signedParams),
  };
};

export default createUploadSignature;
