import { validationResult } from "express-validator";
import type { Request, Response, NextFunction } from "express";

const authValidate = (req: Request, res: Response, next: NextFunction) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  const errors: Record<string, string[]> = {};

  for (const e of result.array({ onlyFirstError: true })) {
    if (e.type !== "field") {
      continue;
    }
    errors[e.path] = [e.msg];
  }
  res.status(422).json({ errors });
};

export default authValidate;
