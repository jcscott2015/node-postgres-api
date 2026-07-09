// src/controllers/auth.controller.ts
import { Request, Response, NextFunction } from "express";
import OAuthServer, {
  Request as OAuthRequest,
  Response as OAuthResponse,
} from "@node-oauth/oauth2-server";
import { oauthModel } from "../oauth2Model.js";
import { catchOAuthAsync } from "../middleware/catchOAuthAsync.js";

const oauth = new OAuthServer({ model: oauthModel });
const isProduction = process.env.NODE_ENV === "production";
const sameSitePolicy: "strict" | "lax" = isProduction ? "strict" : "lax";

// POST /oauth/token
export const handleTokenExchange = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const oauthRequest = new OAuthRequest(req);
    const oauthResponse = new OAuthResponse(res);
    const token = await oauth.token(oauthRequest, oauthResponse);

    if (oauthResponse.headers) {
      res.set(oauthResponse.headers);
    }

    res.cookie("accessToken", token.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: sameSitePolicy,
      expires: token.accessTokenExpiresAt,
    });

    res.status(oauthResponse.status || 200).json({
      tokenType: token.tokenType,
      accessTokenExpiresAt: token.accessTokenExpiresAt,
      scope: token.scope,
    });
  } catch (err) {
    next(err);
  }
};

// GET /secure-rest (Validation Endpoint example)
export const verifyAuthentication = catchOAuthAsync(async (req, res) => {
  const token = await oauth.authenticate(req, res);
  return {
    authenticated: true,
    userId: token.user.id,
    scope: token.scope,
  };
});

export const getSession = (
  req: Request,
  res: Response,
): Response<{ authenticated: boolean; user: Request["user"] }> => {
  return res.status(200).json({
    authenticated: true,
    user: req.user,
  });
};
