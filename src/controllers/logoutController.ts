import { Request, Response } from "express";
import { catchAsync } from "../middleware/index.js";

const isProduction = process.env.NODE_ENV === "production";
const sameSitePolicy: "strict" | "lax" = isProduction ? "strict" : "lax";

export const logout = catchAsync(async (_req: Request, res: Response) => {
  // Clear the cookie by setting its expiration date to a time long in the past
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: isProduction,
    sameSite: sameSitePolicy,
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});
