import { NextFunction, Request, Response } from "express";
import { listCommands } from "../commands/registry.js";
import { runCommand } from "../services/command.service.js";

export const runConversationCommand = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;
    const conversationId = req.params.id as string;
    const input = req.body.input;

    const result = await runCommand(userId, conversationId, input);
    res.status(result.kind === "message" ? 201 : 200).json(result);
  } catch (error) {
    next(error);
  }
};

export const listAvailableCommands = (_req: Request, res: Response) => {
  res.json({ commands: listCommands() });
};
