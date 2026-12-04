import { NextFunction, Request, Response } from "express";
import { createGroup } from "../services/conversation.service.js";
import { emitConversationChanged, emitToConversation } from "../socket/emit.js";
import {
  addMembers,
  clearGroupAvatar,
  createGroupAvatarSignature,
  deleteGroup,
  leaveGroup,
  removeMembers,
  renameGroup,
  setGroupAvatar,
  setMemberRole,
} from "../services/group.service.js";
import { MessageItem } from "../types/message.js";

// Create Group Conversation

// Sends the system message to the members who are in the group NOW,
// then asks every affected user (even a removed one) to refresh their sidebar.
const publish = (
  conversationId: string,
  systemMessage: MessageItem | null,
  extraUserIds: string[] = [],
) => {
  if (systemMessage)
    void emitToConversation(conversationId, "newMessage", systemMessage);
  void emitConversationChanged(conversationId, extraUserIds);
};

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

    const systemMessage = await addMembers(
      conversationId,
      currentUserId,
      userIds,
    );
    publish(conversationId, systemMessage);

    res.status(200).end();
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

    const systemMessage = await removeMembers(
      conversationId,
      currentUserId,
      targetUserId,
    );
    publish(conversationId, systemMessage, [targetUserId]);

    res.status(200).json({ systemMessage }).end();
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

    const systemMessage = await leaveGroup(conversationId, currentUserId);
    publish(conversationId, systemMessage, [currentUserId]);
    res.status(200).end();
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

    const systemMessage = await setMemberRole(
      conversationId,
      currentUserId,
      targetUserId,
      role,
    );
    publish(conversationId, systemMessage);
    res.status(200).end();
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

    const systemMessage = await renameGroup(
      conversationId,
      currentUserId,
      name,
    );
    publish(conversationId, systemMessage);
    res.status(200).end();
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

// Post Avatar For Group
export const createGroupAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id;

    const signature = await createGroupAvatarSignature(conversationId, userId);
    res.status(200).json({ signature });
  } catch (error) {
    next(error);
  }
};

//Change and save Group Avatar
export const saveGroupAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id;
    const { url, publicId } = req.body;

    const systemMessage = await setGroupAvatar(conversationId, userId, {
      url,
      publicId,
    });

    publish(conversationId, systemMessage);

    res.status(200).end();
  } catch (error) {
    next(error);
  }
};

// clear Group Avatar
export const removeGroupAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const conversationId = req.params.id as string;
    const userId = req.user!.id;

    const systemMessage = await clearGroupAvatar(conversationId, userId);
    publish(conversationId, systemMessage);

    res.status(200).end();
  } catch (error) {
    next(error);
  }
};
