import { OAuthUserContext } from "../oauth2Model";

declare global {
  namespace Express {
    interface Request {
      // Safely attach your fully-typed oauth user profile properties
      user?: OAuthUserContext;
    }
  }
}
