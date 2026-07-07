import { Request, Response, NextFunction } from "express";
import { logger } from "./logger.js";

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): unknown => {
  const errorMessage =
    err instanceof Error ? err.message : "An unexpected server error occurred";
  const errorStack = err instanceof Error ? err.stack : undefined;

  // Stream structural diagnostics straight into your Docker logs
  logger.error({
    message: errorMessage,
    stack: errorStack,
    path: req.originalUrl,
    method: req.method,
  });

  // Production vs Development visibility toggle
  const isDevelopment = process.env.NODE_ENV === "development";

  return res.status(500).json({
    status: "error",
    message: errorMessage,
    ...(isDevelopment && { stack: errorStack }), // Only expose the engine stack trace in local development
  });
};
