import { Request, Response, NextFunction } from "express";
import {
  createGroup,
  getConversationById,
  listConversations,
  startDirect,
} from "../services/conversation.service.js";
import { emitToConversation } from "../socket/emit.js";

// Start (or open) a direct conversation
export const startDirectConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const currentUserId = req.user!.id; // user came from server access Token (me)
    const { userId: targetUserId } = req.body; // Another user came from frontend => body

    const { conversation, created } = await startDirect(
      currentUserId,
      targetUserId,
    );
    res.status(created ? 201 : 200).json({ conversation });
  } catch (error) {
    next(error);
  }
};

// Get All Conversation
export const getAllConversations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const currentUserId = req.user!.id;

    const conversations = await listConversations(currentUserId);
    res.status(200).json({ conversations });
  } catch (error) {
    next(error);
  }
};

// Get Single Conversation
export const getConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id; // currentUserId (me)

    const conversation = await getConversationById(
      conversationId,
      currentUserId,
    );
    res.status(200).json({ conversation });
  } catch (error) {
    next(error);
  }
};

// Create Group Conversation

export const createGroupConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const currentUserId = req.user!.id;
  const { name, memberIds } = req.body;

  try {
    const conversation = await createGroup(currentUserId, name, memberIds);
    // let the members' sidebars refresh right away
    void emitToConversation(conversation.id, "conversation:changed", {
      conversationId: conversation.id,
    });

    res.status(201).json({ conversation });
  } catch (error) {
    next(error);
  }
};
