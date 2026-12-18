import { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import {
  removeSubscription,
  saveSubscription,
} from "../services/push.service.js";

export const publicKey = (_req: Request, res: Response) => {
  res.status(200).json({ publicKey: env.VAPID_PUBLIC_KEY });
};

export const subscribe = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user!.id as string;
  const { endpoint, keys } = req.body;
  const userAgent = req.get("user-agent");

  try {
    await saveSubscription(userId, { endpoint, keys }, userAgent);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const unsubscribe = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user!.id as string;
  const endpoint = req.body.endpoint;

  try {
    await removeSubscription(userId, endpoint);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
