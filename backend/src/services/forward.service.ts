import crypto from "node:crypto";
import {
  MessageItem,
  MessageLike,
  SendMessagePayload,
} from "../types/message.js";
import { copyAsset } from "./upload.service.js";
import { getMemberShipAnyStatus } from "../utils/memberShip.js";
import Message from "../models/message.model.js";
import HttpError from "../utils/httpError.js";
import { sendMessage } from "./message.service.js";

export const MAX_FORWARD_TARGET: number = 5;
export type ForwardResult = {
  conversationId: string;
  message: MessageItem | null;
  error?: string;
};

// Builds the payload for a target chat. Files are copied into the target chat's own folder.
export const buildForwardPayload = async (
  source: MessageLike,
  targetId: string,
): Promise<SendMessagePayload> => {
  if (source.type === "audio" && source.audio) {
    const copyAudio = await copyAsset(
      source.audio.url,
      `nexora/audio/${targetId}/${crypto.randomUUID()}`,
      "video",
    );
    return {
      type: "audio",
      audio: {
        url: copyAudio.url,
        publicId: copyAudio.publicId,
        durationSec: source.audio.durationSec,
      },
    };
  }

  if (source.type === "image" && source.image) {
    const copyImage = await copyAsset(
      source.image.url,
      `nexora/image/${targetId}/${crypto.randomUUID()}`,
      "image",
    );
    return {
      type: "image",
      image: {
        url: copyImage.url,
        publicId: copyImage.publicId,
        width: source.image.width,
        height: source.image.height,
      },
      ...(source.text ? { text: source.text } : {}),
    };
  }

  return { type: "text", text: source.text ?? "" };
};

export const forwardMessage = async (
  sourceConversationIds: string,
  userId: string,
  messageId: string,
  targetConversationId: string[],
): Promise<ForwardResult[]> => {
  const membership = await getMemberShipAnyStatus(
    sourceConversationIds,
    userId,
  );
  if (!membership) {
    throw new HttpError(403, "You are not a member of this conversation.");
  }
  const status = membership.status ?? "active";
  const visibleUntil = membership.lastVisibleMessageId?.toString();
  if (status !== "active" && (!visibleUntil || messageId > visibleUntil)) {
    throw new HttpError(403, "You are not a member of this conversation.");
  }

  //   Source Of Message
  const source = await Message.findOne({
    _id: messageId,
    conversationId: sourceConversationIds,
  }).lean();

  const hiddenForMe = source?.hiddenFor?.some((id) => id.toString() === userId);

  if (!source || source.deletedAt || hiddenForMe) {
    throw new HttpError(400, "This message cannot be forwarded.");
  }

  if (source.type === "system") {
    throw new HttpError(400, "This message cannot be forwarded.");
  }

  const targets = [...new Set(targetConversationId)];

  if (targets.length === 0 || targets.length > MAX_FORWARD_TARGET) {
    throw new HttpError(
      400,
      `Choose between 1 and ${MAX_FORWARD_TARGET} chats `,
    );
  }

  const results: ForwardResult[] = [];

  for (const targetId of targets) {
    try {
      const payload = await buildForwardPayload(source, targetId);
      const message = await sendMessage(targetId, userId, payload, {
        forwarded: true,
      });

      results.push({ conversationId: targetId, message });
    } catch (error) {
      results.push({
        conversationId: targetId,
        message: null,
        error:
          error instanceof HttpError
            ? error.message
            : "Could not forward the message.",
      });
    }
  }

  return results;
};
