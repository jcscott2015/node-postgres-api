// src/controllers/auth.controller.ts
import OAuthServer from "@node-oauth/oauth2-server";
import { oauthModel } from "../oauth2Model.js";
import { catchOAuthAsync } from "../middleware/catchOAuthAsync.js";

const oauth = new OAuthServer({ model: oauthModel });

// POST /oauth/token
export const handleTokenExchange = catchOAuthAsync(async (req, res) => {
  const token = await oauth.token(req, res);
  return token; // Automatically returns the JSON token profile via the wrapper
});

// GET /secure-rest (Validation Endpoint example)
export const verifyAuthentication = catchOAuthAsync(async (req, res) => {
  const token = await oauth.authenticate(req, res);
  return {
    authenticated: true,
    userId: token.user.id,
    scope: token.scope,
  };
});
