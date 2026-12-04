import { env } from "../config/env.js";
import { MessageAudio } from "../types/message.js";
import HttpError from "./httpError.js";

export const assertValidAudio = (
  conversationId: string,
  audio: MessageAudio,
) => {
  const prefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/video/upload/`;
  const okUrl = audio.url.startsWith(prefix);
  const okId = audio.publicId.startsWith(`nexora/audio/${conversationId}/`);
  const okDuration = audio.durationSec >= 0.5 && audio.durationSec <= 300;

  if (!okUrl || !okId || !okDuration)
    throw new HttpError(400, "Invalid audio message.");
};
