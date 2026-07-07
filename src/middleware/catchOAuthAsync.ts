import { Request, Response, NextFunction } from "express";
import {
  Request as OAuthReq,
  Response as OAuthRes,
} from "@node-oauth/oauth2-server";

export const catchOAuthAsync = (
  fn: (oauthReq: OAuthReq, oauthRes: OAuthRes) => Promise<unknown>,
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const oauthRequest = new OAuthReq(req);
    const oauthResponse = new OAuthRes(res);

    fn(oauthRequest, oauthResponse)
      .then((data) => {
        if (oauthResponse.headers) {
          res.set(oauthResponse.headers);
        }
        res.status(oauthResponse.status || 200);

        return res.json(data);
      })
      .catch((err) => {
        next(err);
      });
  };
};
