import { Request, Response, NextFunction } from "express";
import { getIceServers } from "../services/ice.service.js";

// GET /api/calls/ice-servers
export const iceServers = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.status(200).json({ iceServers: await getIceServers() });
  } catch (error) {
    next(error);
  }
};
