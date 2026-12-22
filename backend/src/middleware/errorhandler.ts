import type { Request, Response, NextFunction } from "express";
import HttpError from "../utils/httpError.js";

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({ message: "Not found" });
};

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    return next();
  }

  if (err instanceof HttpError) {
    const body = {
      message: err.errors ?? err.message,
      ...(err.code && { code: err.code }),
    };
    return res.status(err.status).json(body);
  }

  if ("type" in err && err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON body." });
  }

  console.error(err);
  res.status(500).json({ message: "Something went wrong." });
};
