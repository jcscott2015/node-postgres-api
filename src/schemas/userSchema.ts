import { z } from "zod";
import { Request } from "express";

// Schema for numerical URL parameters
export const idParamSchema = z.object({
  id: z.string().transform((val, ctx) => {
    const parsed = parseInt(val, 10);
    if (isNaN(parsed)) {
      ctx.addIssue({
        code: "invalid_type",
        expected: "string",
        message: "ID must be a valid number",
      });
      return z.NEVER;
    }
    return parsed;
  }),
});

// Schema for POST/PUT Request Body
export const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  email: z.email("Invalid email address format"),
});

// Schema for PATCH Request Body
export const updateUserSchema = createUserSchema.partial();

// Infer static TypeScript types from Zod schemas
export type ValidatedIdParam = z.infer<typeof idParamSchema>;
export type CreateUserBody = z.infer<typeof createUserSchema>;
export type UpdateUserBody = z.infer<typeof updateUserSchema>;

// Base structural type replacement that overrides standard Express objects without 'any'
export type TypedRequest<
  Params = Record<string, never>,
  Body = Record<string, never>,
> = Request & {
  params: Params;
  body: Body;
};
