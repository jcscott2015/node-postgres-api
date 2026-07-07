import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET, type DecodedAccessTokenPayload } from "../oauth2Model.js";

export const requireAuthentication = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) {
    res.status(401).json({
      error: "unauthorized",
      message:
        "Authentication token is missing. Please provide a Bearer token.",
    });
    return;
  }

  try {
    const verifiedResult = jwt.verify(token, JWT_SECRET);
    if (!verifiedResult || typeof verifiedResult === "string") {
      res
        .status(401)
        .json({ error: "unauthorized", message: "Invalid token structure." });
      return;
    }
    const decoded = verifiedResult as DecodedAccessTokenPayload;
    req.user = {
      sub: decoded.sub,
      clientId: decoded.clientId,
      exp: decoded.exp,
    };

    // Authentication passed! Move to your data controllers (like getUsers)
    next();
  } catch (err: any) {
    // Catch expired signatures or altered keys and block them instantly
    res.status(401).json({
      error: "unauthorized",
      message: err.message || "Token verification failed.",
    });
  }
};
