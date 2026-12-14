import { Request, Response, NextFunction } from "express";
import {
  clearConversation,
  deleteMyMembership,
  getConversationById,
  listConversations,
  startDirect,
} from "../services/conversation.service.js";
import { emitConversationChanged, emitToUser } from "../socket/emit.js";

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

// DELETE /api/conversations/:id/membership
export const deleteMyGroupMembership = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;

    await deleteMyMembership(conversationId, currentUserId);
    void emitConversationChanged(conversationId, [currentUserId]); // refreshes his other tabs
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// POST /api/conversations/:id/clear
export const clearMyConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id;

    await clearConversation(conversationId, userId, Boolean(req.body.hide));
    emitToUser(userId, "conversation:changed", { conversationId }); // refreshes his other tabs
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
