import {
  AuthorizationCodeModel,
  ClientCredentialsModel,
  Client,
  User,
  Token,
  AuthorizationCode,
} from "@node-oauth/oauth2-server";
import { db } from "./db.js";
import jwt from "jsonwebtoken";

export interface OAuthUserContext extends jwt.JwtPayload {
  sub: string; // The User ID or Service Account string identifier
  clientId: string; // The verified Client ID application string
  scope?: string | string[];
}

export interface DecodedAccessTokenPayload extends jwt.JwtPayload {
  sub: string;
  clientId: string;
  exp: number; // The Unix timestamp number representing expiration
}

export const JWT_SECRET = process.env.JWT_SECRET || "demo-client-secret";

export const oauthModel: AuthorizationCodeModel & ClientCredentialsModel = {
  // Fetch Client Profile
  getClient: async (
    clientId: string,
    _clientSecret?: string,
  ): Promise<Client | null> => {
    const queryText =
      "SELECT id, client_secret, grants, redirect_uris FROM oauth_clients WHERE id = $1";
    const { rows } = await db.query(queryText, [clientId]);
    if (rows.length === 0) return null;
    const dbClient = rows[0];

    return {
      id: dbClient.id,
      clientSecret: dbClient.client_secret,
      grants: dbClient.grants,
      redirectUris: dbClient.redirect_uris,
    };
  },

  // Satisfies the ClientCredentialsModel interface requirements perfectly
  getUserFromClient: async (client: Client): Promise<User | null> => {
    return { id: `service-account-${client.id}` };
  },

  // Generate cryptographically verifiable JWT Access Tokens
  generateAccessToken: async (
    client: Client,
    user: User,
    scope: string | string[],
  ): Promise<string> => {
    const payload = {
      sub: user?.id || "client-app",
      clientId: client.id,
      scope: scope,
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });
  },

  // Persist and Save Generated Tokens
  saveToken: async (
    token: Token,
    client: Client,
    user: User,
  ): Promise<Token> => {
    return {
      accessToken: token.accessToken,
      accessTokenExpiresAt: token.accessTokenExpiresAt,
      client: client,
      user: user,
    };
  },

  // Fallback Validation for REST Middleware
  getAccessToken: async (accessToken: string): Promise<Token | null> => {
    try {
      const verifiedResult = jwt.verify(accessToken, JWT_SECRET);

      if (!verifiedResult || typeof verifiedResult === "string") {
        return null;
      }

      const decoded = verifiedResult as DecodedAccessTokenPayload;

      const expirationDate = new Date(decoded.exp * 1000);

      return {
        accessToken,
        accessTokenExpiresAt: expirationDate,
        client: { id: decoded.clientId, grants: [] },
        user: { id: decoded.sub },
      };
    } catch (err) {
      return null;
    }
  },

  // Abstract Interface requirements for AuthorizationCodeModel matching
  saveAuthorizationCode: async (
    code: AuthorizationCode,
    client: Client,
    user: User,
  ): Promise<AuthorizationCode> => {
    return code;
  },
  getAuthorizationCode: async (
    code: string,
  ): Promise<AuthorizationCode | null> => {
    return null;
  },
  revokeAuthorizationCode: async (
    code: AuthorizationCode,
  ): Promise<boolean> => {
    return true;
  },
};
