import crypto from "node:crypto";

import { assertMember } from "../utils/memberShip.js";
import { env } from "../config/env.js";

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
