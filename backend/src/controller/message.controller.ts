import { Request, Response, NextFunction } from "express";
import {
  deleteMessage,
  editMessage,
  listMessages,
  markRead,
  sendMessage,
} from "../services/message.service.js";
import { emitToConversation, emitToUser } from "../socket/emit.js";

import { SendMessagePayload } from "../types/message.js";
import {
  createAudioUploadSignature,
  createImageUploadSignature,
} from "../services/upload.service.js";
import { forwardMessage } from "../services/forward.service.js";
import { notifyNewMessage } from "../services/notification.service.js";
import { publishNewMessage } from "../services/publish.service.js";

// POST /api/conversations/:id/messages
export const postMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;

    const { type = "text", text, audio, image, replyToId } = req.body;

    const payload: SendMessagePayload = {
      type,
      text,
      audio,
      image,
    };

    const message = await sendMessage(conversationId, currentUserId, payload, {
      replyToId,
    });
    await publishNewMessage(conversationId, message);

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

// Edit Message
export const patchMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id as string;
    const messageId = req.params.messageId as string;
    const text = req.body.text;

    const message = await editMessage(conversationId, userId, messageId, text);
    if (message)
      void emitToConversation(conversationId, "message:updated", message);

    res.status(200).json({ message });
  } catch (error) {
    next(error);
  }
};

// Delete Message
export const removeMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id as string;
    const messageId = req.params.messageId as string;
    const scope = req.query.scope as "me" | "everyone";

    const message = await deleteMessage(
      conversationId,
      userId,
      messageId,
      scope,
    );

    if (scope === "everyone" && message) {
      void emitToConversation(conversationId, "message:deleted", {
        conversationId,
        messageId,
        scope,
        message,
      });
    } else if (scope === "me") {
      emitToUser(userId, "message:deleted", {
        conversationId,
        messageId,
        scope,
        message: null,
      });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const forwardMessageToConversations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const conversationId = req.params.id as string;
  const userId = req.user!.id;
  const messageId = req.params.messageId as string;
  const targetConversationIds = req.body.targetConversationIds as string[];

  try {
    const results = await forwardMessage(
      conversationId,
      userId,
      messageId,
      targetConversationIds,
    );

    for (const result of results) {
      if (result.message) {
        void emitToConversation(
          result.conversationId,
          "newMessage",
          result.message,
        );
        void notifyNewMessage(result.conversationId, result.message);
      }
    }

    res.status(200).json({ results });
  } catch (error) {
    next(error);
  }
};
