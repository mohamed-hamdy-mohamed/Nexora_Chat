import { apiClient } from "@/lib/api-client";
import type {
  MessageItem,
  MessageListResponse,
  SendMessagePayload,
} from "../types";

export type CommandDefinition = {
  name: string;
  summary: string;
  usage: string;
};

export type CommandResult =
  | { kind: "ephemeral"; text: string }
  | { kind: "message"; message: MessageItem };

export async function listCommands() {
  const { data } = await apiClient.get<{ commands: CommandDefinition[] }>(
    "/commands",
  );
  return data.commands;
}

export async function sendCommand(conversationId: string, input: string) {
  const { data } = await apiClient.post<CommandResult>(
    `/conversations/${encodeURIComponent(conversationId)}/commands`,
    { input },
  );
  return data;
}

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

export type ForwardMessageResult = {
  conversationId: string;
  message: MessageItem | null;
  error?: string;
};

export async function forwardMessage(
  conversationId: string,
  messageId: string,
  targetConversationIds: string[],
) {
  const { data } = await apiClient.post<{ results: ForwardMessageResult[] }>(
    `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/forward`,
    { targetConversationIds },
  );

  return data.results;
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

export async function editMessage(
  conversationId: string,
  messageId: string,
  text: string,
) {
  const { data } = await apiClient.patch<{ message: MessageItem | null }>(
    `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
    { text },
  );

  return data.message;
}

export async function deleteMessage(
  conversationId: string,
  messageId: string,
  scope: "me" | "everyone",
) {
  await apiClient.delete(
    `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
    { params: { scope } },
  );
}

type AudioUploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
};

type ImageUploadSignature = {
  cloudName: string;
  apiKey: string;
  resourceType: string;
  params: Record<string, string | number | boolean>;
  signature: string;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function sendAudioMessage(
  conversationId: string,
  blob: Blob,
  durationSec: number,
  replyToId?: string,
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
    ...(replyToId ? { replyToId } : {}),
  });
}

export async function sendImageMessage(
  conversationId: string,
  file: File,
  caption: string,
  replyToId?: string,
) {
  const { data: signature } = await apiClient.post<ImageUploadSignature>(
    `/conversations/${encodeURIComponent(conversationId)}/messages/image-signature`,
  );
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signature.apiKey);
  formData.append("signature", signature.signature);
  for (const [key, value] of Object.entries(signature.params)) {
    formData.append(key, String(value));
  }

  let uploadResponse: Response;
  try {
    uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/${encodeURIComponent(signature.resourceType)}/upload`,
      { method: "POST", body: formData },
    );
  } catch {
    throw new Error(
      "Could not upload the image. Check your connection and try again.",
    );
  }
  if (!uploadResponse.ok) {
    throw new Error("Image upload failed. Please try again.");
  }

  const uploadResult: unknown = await uploadResponse.json();
  if (
    !isObject(uploadResult) ||
    typeof uploadResult.secure_url !== "string" ||
    typeof uploadResult.public_id !== "string" ||
    typeof uploadResult.width !== "number" ||
    typeof uploadResult.height !== "number"
  ) {
    throw new Error("Cloudinary returned an invalid image upload response.");
  }

  const trimmedCaption = caption.trim();
  return sendMessage(conversationId, {
    type: "image",
    image: {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      width: uploadResult.width,
      height: uploadResult.height,
    },
    ...(trimmedCaption ? { text: trimmedCaption } : {}),
    ...(replyToId ? { replyToId } : {}),
  });
}
