import { apiClient } from "@/lib/api-client";
import type {
  MessageItem,
  MessageListResponse,
  SendMessagePayload,
} from "../types";

export async function listMessages(
  conversationId: string,
  before?: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<MessageListResponse>(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      signal,
      params: before ? { before, limit: 30 } : { limit: 30 },
    },
  );

  return data;
}

export async function sendMessage(
  conversationId: string,
  payload: SendMessagePayload,
) {
  const { data } = await apiClient.post<{ message: MessageItem }>(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    payload,
  );

  return data.message;
}

type AudioUploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function sendAudioMessage(
  conversationId: string,
  blob: Blob,
  durationSec: number,
) {
  const { data: signature } = await apiClient.post<AudioUploadSignature>(
    `/conversations/${encodeURIComponent(conversationId)}/messages/audio-signature`,
  );
  const formData = new FormData();
  const extension =
    blob.type
      .split(";")[0]
      ?.split("/")
      .at(-1)
      ?.replace(/[^a-z0-9]/gi, "") || "webm";

  formData.append("file", blob, `voice-message.${extension}`);
  formData.append("api_key", signature.apiKey);
  formData.append("timestamp", String(signature.timestamp));
  formData.append("folder", signature.folder);
  formData.append("signature", signature.signature);

  let uploadResponse: Response;
  try {
    uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/video/upload`,
      { method: "POST", body: formData },
    );
  } catch {
    throw new Error(
      "Could not upload the voice message. Check your connection and try again.",
    );
  }
  if (!uploadResponse.ok) {
    throw new Error("Audio upload failed. Please try again.");
  }

  const uploadResult: unknown = await uploadResponse.json();
  if (
    !isObject(uploadResult) ||
    typeof uploadResult.secure_url !== "string" ||
    typeof uploadResult.public_id !== "string"
  ) {
    throw new Error("Cloudinary returned an invalid audio upload response.");
  }

  return sendMessage(conversationId, {
    type: "audio",
    audio: {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      durationSec,
    },
  });
}
