import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET, type DecodedAccessTokenPayload } from "../oauth2Model.js";

const getCookieValue = (
  cookieHeader: string | undefined,
  cookieName: string,
): string | undefined => {
  if (!cookieHeader) {
    return undefined;
  }

  const cookies = cookieHeader.split(";");
  for (const cookie of cookies) {
    const [name, ...valueParts] = cookie.trim().split("=");
    if (name === cookieName) {
      return decodeURIComponent(valueParts.join("="));
    }
  }

  return undefined;
};

export const requireAuthentication = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : undefined;
  const cookieToken = getCookieValue(req.headers.cookie, "accessToken");
  const token = bearerToken || cookieToken;

  if (!token) {
    res.status(401).json({
      error: "unauthorized",
      message:
        "Authentication token is missing. Provide a Bearer token or accessToken cookie.",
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
  } catch (err: unknown) {
    // Catch expired signatures or altered keys and block them instantly
    res.status(401).json({
      error: "unauthorized",
      message:
        err instanceof Error ? err.message : "Token verification failed.",
    });
  }
};
