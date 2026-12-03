import { NextFunction, Request, Response } from "express";
import { createGroup } from "../services/conversation.service.js";
import { emitConversationChanged, emitToConversation } from "../socket/emit.js";
import {
  addMembers,
  deleteGroup,
  leaveGroup,
  removeMembers,
  renameGroup,
  setMemberRole,
} from "../services/group.service.js";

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
    void emitConversationChanged(conversation.id);
    res.status(201).json({ conversation });
  } catch (error) {
    next(error);
  }
};

// Add Member To Conversation Group
export const addGroupMembers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const { userIds } = req.body;

    await addMembers(conversationId, currentUserId, userIds);
    void emitConversationChanged(conversationId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Remove Member From Conversation Group
export const removeGroupMember = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const targetUserId = req.params.userId as string;

    await removeMembers(conversationId, currentUserId, targetUserId);
    void emitConversationChanged(conversationId, [targetUserId]);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Leave Member From Conversation Group
export const leaveGroupConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;

    await leaveGroup(conversationId, currentUserId);
    void emitConversationChanged(conversationId, [currentUserId]);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Set Role Member To Admin
export const setGroupMemberRole = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const targetUserId = req.params.userId as string;
    const { role } = req.body;

    await setMemberRole(conversationId, currentUserId, targetUserId, role);
    void emitConversationChanged(conversationId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Rename Group Conversation
export const renameGroupConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;
    const { name } = req.body;

    await renameGroup(conversationId, currentUserId, name);
    void emitConversationChanged(conversationId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Delete Group Conversation
export const deleteGroupConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const currentUserId = req.user!.id;

    const membersIds = await deleteGroup(conversationId, currentUserId);
    void emitConversationChanged(conversationId, membersIds);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
