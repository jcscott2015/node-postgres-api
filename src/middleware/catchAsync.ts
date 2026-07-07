import { Request, Response, NextFunction } from "express";

// Keeps full type integrity of your controllers without using 'any'
export const catchAsync = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
};
