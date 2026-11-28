import { Request, Response, NextFunction } from "express";
import { getSearchUsers } from "../services/user.service.js";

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
