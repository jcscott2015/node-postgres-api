import express from "express";
import cors from "cors";
import * as userController from "./controllers/userController.js";
import { logout } from "./controllers/logoutController.js";
import {
  errorHandler,
  morganMiddleware,
  requireAuthentication,
  validateRequest,
} from "./middleware/index.js";
import {
  idParamSchema,
  createUserSchema,
  updateUserSchema,
} from "./schemas/userSchema.js";
import {
  handleTokenExchange,
  getSession,
  verifyAuthentication,
} from "./controllers/index.js";

const app = express();

const allowedOrigins = ["http://localhost:3000", "http://localhost:5173"];

app.use(
  cors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (like mobile apps or curl) or matching origins
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.set("json spaces", 2);

// Attach Winston structured logger middleware
app.use(morganMiddleware);

// --- REST Endpoints ---

// Token Exchange Endpoint
app.post("/oauth/token", handleTokenExchange);
app.post("/oauth/logout", logout);
app.get("/oauth/session", requireAuthentication, getSession);
app.get("/secure-rest", requireAuthentication, verifyAuthentication);

// GET All Users
app.get("/api/users", requireAuthentication, userController.getUsers);

// POST Create User (Validates incoming JSON body strings)
app.post(
  "/api/users",
  requireAuthentication,
  validateRequest({ body: createUserSchema }),
  userController.createUser,
);

// GET Single User By ID (Validates URL parameter format constraints)
app.get(
  "/api/users/:id",
  requireAuthentication,
  validateRequest({ params: idParamSchema }),
  userController.getUserById,
);

// PUT Update Existing User (Requires BOTH parameter and body checking filters)
app.put(
  "/api/users/:id",
  requireAuthentication,
  validateRequest({ params: idParamSchema, body: createUserSchema }),
  userController.updateUser,
);

// PATCH Update Existing User (Requires BOTH parameter and body checking filters)
app.patch(
  "/api/users/:id",
  requireAuthentication,
  validateRequest({ params: idParamSchema, body: updateUserSchema }),
  userController.patchUser,
);

// DELETE A User By ID (Requires parameter checking filter matches)
app.delete(
  "/api/users/:id",
  requireAuthentication,
  validateRequest({ params: idParamSchema }),
  userController.deleteUser,
);

app.use(errorHandler);

export default app;
