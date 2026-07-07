import { Request, Response } from "express";
import { catchAsync } from "../middleware/index.js";

export const logout = catchAsync(async (_req: Request, res: Response) => {
  // Clear the cookie by setting its expiration date to a time long in the past
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: true, // Set to true in production for HTTPS pipelines
    sameSite: "strict", // Prevents CSRF attacks
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});
