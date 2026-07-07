import { Request, Response, NextFunction } from "express";
import { z, ZodError } from "zod";

export const validateRequest = (schemas: {
  params?: z.ZodTypeAny;
  body?: z.ZodTypeAny;
}) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<unknown> => {
    try {
      if (schemas.params) {
        // Cast to unknown first to let Zod securely update parameters into numerical primitives
        req.params = (await schemas.params.parseAsync(
          req.params,
        )) as unknown as Request["params"];
      }
      if (schemas.body) {
        req.body = (await schemas.body.parseAsync(
          req.body,
        )) as unknown as Request["body"];
      }
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          status: "fail",
          errors: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
      }
      return res.status(500).json({ error: "Internal validation failure" });
    }
  };
};
