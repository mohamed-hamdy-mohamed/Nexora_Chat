import crypto from "node:crypto";
import { env } from "../config/env.js";
import { assertMember } from "../utils/memberShip.js";
import HttpError from "../utils/httpError.js";

type UploadParams = Record<string, string | number | boolean>;

export const userAvatarPublicId = (userId: string) =>
  `nexora/avatars/users/${userId}`;

export const groupAvatarPublicId = (conversationId: string) =>
  `nexora/avatars/groups/${conversationId}`;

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

// Upload Audio Signature
export const createAudioUploadSignature = async (
  conversationId: string,
  userId: string,
) => {
  await assertMember(conversationId, userId);

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `nexora/audio/${conversationId}`;
  // Cloudinary signs the sorted params ("a=1&b=2") followed by the API secret, using SHA-1.
  const signature = crypto
    .createHash("sha1")
    .update(
      `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`,
    )
    .digest("hex");

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    timestamp,
    folder,
    signature,
  };
};

// Upload Signature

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

// Upload Image Signature
export const createImageUploadSignature = async (
  conversationId: string,
  userId: string,
) => {
  await assertMember(conversationId, userId);
  return createUploadSignature("image", {
    folder: `nexora/image/${conversationId}`,
    allowed_formats: "jpg,png,webp,gif",
  });
};

// Upload Avatar Signature
export const createAvatarUploadSignature = async (publicId: string) => {
  return createUploadSignature("image", {
    public_id: publicId,
    overwrite: true,
    invalidate: true,
    allowed_formats: "jpg,png,webp",
  });
};

// Best effort: a failure only leaves an orphan file in Cloudinary.
export const destroyAsset = async (
  publicId: string,
  resourceType: "image" | "video",
) => {
  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const body = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      api_key: env.CLOUDINARY_API_KEY,
      signature: sign({ public_id: publicId, timestamp }),
    });

    await fetch(
      `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/destroy`,
      { method: "POST", body },
    );
  } catch (error: any) {
    console.error("Could not delete asset:", error.message);
  }
};

// copy Asset
export const copyAsset = async (
  sourceUrl: string,
  publicId: string,
  resourceType: "image" | "video",
) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const body = new URLSearchParams({
    file: sourceUrl,
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: env.CLOUDINARY_API_KEY,
    signature: sign({ public_id: publicId, timestamp }),
  });

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
    { method: "POST", body },
  );
  if (!response.ok) throw new HttpError(502, "Could not copy the file.");

  const data = (await response.json()) as {
    secure_url: string;
    public_id: string;
  };
  return { url: data.secure_url, publicId: data.public_id };
};
