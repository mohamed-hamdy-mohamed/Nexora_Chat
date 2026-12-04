import { env } from "../config/env.js";
import { MessageImage } from "../types/message.js";
import HttpError from "./httpError.js";

export const assertValidImage = async (
  conversationId: string,
  image: MessageImage,
) => {
  const prefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload`;
  const valid =
    image.url.startsWith(prefix) &&
    image.url.includes(image.publicId) &&
    image.publicId.startsWith(`nexora/image/${conversationId}`);
  if (!valid) throw new HttpError(400, "Invalid image message.");
};

export const assertValidAvatar = async (
  expectedPublicId: string,
  avatar: { url: string; publicId: string },
) => {
  const prefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload`;
  const valid =
    avatar.publicId === expectedPublicId &&
    avatar.url.startsWith(prefix) &&
    avatar.url.includes(expectedPublicId);

  if (!valid) throw new HttpError(400, "Invalid avatar.");
};
