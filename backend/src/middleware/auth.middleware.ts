import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/token.js";

const isAuth = (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies.accessToken;
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

export default isAuth;
