import { Request, Response, NextFunction } from "express";
import {
  clearUserAvatar,
  createUserAvatarSignature,
  getSearchUsers,
  setUserAvatar,
} from "../services/user.service.js";
import { emitUserUpdated } from "../socket/emit.js";

// Search User
export const search = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const q = req.query.q as string;
  const userId = req.user!.id;

  try {
    const users = await getSearchUsers(q, userId);
    res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};

// Post Avatar
export const createUserAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;

    const signature = await createUserAvatarSignature(userId);
    res.status(200).json({ signature });
  } catch (error) {
    next(error);
  }
};

// Set Or Change Avatar
export const saveAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;
    const { url, publicId } = req.body;

    const avatarUrl = await setUserAvatar(userId, { url, publicId });
    void emitUserUpdated(userId, { avatarUrl });
    res.status(200).json({ avatarUrl });
  } catch (error) {
    next(error);
  }
};

// Remove Avatar
export const removeAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;
    await clearUserAvatar(userId);
    void emitUserUpdated(userId, { avatarUrl: null });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
