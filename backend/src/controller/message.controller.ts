import { Request, Response, NextFunction } from "express";
import {
  listMessages,
  markRead,
  sendMessage,
} from "../services/message.service.js";
import { emitToConversation } from "../socket/emit.js";

import { SendMessagePayload } from "../types/message.js";
import {
  createAudioUploadSignature,
  createImageUploadSignature,
} from "../services/upload.service.js";

// POST /api/conversations/:id/messages
export const postMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const payload: SendMessagePayload = req.body;

    const message = await sendMessage(conversationId, currentUserId, payload);
    void emitToConversation(conversationId, "newMessage", message);
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
};

// GET /api/conversations/:id/messages?before=<id>&limit=30
export const getMessages = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const before = req.query.before as string | undefined;
    const limit = req.query.limit ? Number(req.query.limit) : undefined;

    const result = await listMessages(
      conversationId,
      currentUserId,
      before,
      limit,
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// Mark Message As Read
export const markConversationRead = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const { messageId } = req.body;

    const changed = await markRead(conversationId, currentUserId, messageId);
    if (changed) {
      void emitToConversation(conversationId, "message:read", {
        conversationId,
        userId: currentUserId,
        lastReadMessageId: messageId,
      });
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Create Audio Signature
export const createAudioSignature = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id;

    const signature = await createAudioUploadSignature(conversationId, userId);

    res.status(200).json(signature);
  } catch (error) {
    next(error);
  }
};

// Create Audio Signature
export const createImageSignature = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id;
    const signature = await createImageUploadSignature(conversationId, userId);

    res.status(200).json(signature);
  } catch (error) {
    next(error);
  }
};
