import { WebSocketServer, WebSocket } from "ws";
import { Request, Response, NextFunction } from "express";
import { IncomingMessage, Server } from "http";
import jwt from "jsonwebtoken";
import { JWT_SECRET, OAuthUserContext } from "./oauth2Model.js";
import { logger } from "./middleware/logger.js";
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  patchUser,
  deleteUser,
} from "./controllers/userController.js";

// Enforce structured message contracts instead of 'any'
export interface SocketEvent {
  event:
    | "subscribe"
    | "ping"
    | "create_user"
    | "get_user"
    | "list_users"
    | "update_user"
    | "patch_user"
    | "delete_user";
  payload: unknown;
}

export type SocketHandler<
  B,
  D = unknown,
  P extends Record<string, unknown> = Record<string, unknown>,
> = (
  req: Request<P, unknown, B>,
  res: Response<D>,
  next: NextFunction,
) => void | Promise<void>;

// Keep track of active connected client connections
const clients = new Set<WebSocket>();

export const initWebSocketServer = (server: Server): WebSocketServer => {
  const wss = new WebSocketServer({ noServer: true, path: "/ws" });
  server.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url || "", `http://${request.headers.host}`);

    // Verify the client is targeting your specific WebSocket path
    if (url.pathname !== "/ws") {
      socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
      socket.destroy();
      return;
    }

    const subprotocols = request.headers["sec-websocket-protocol"];

    if (!subprotocols || typeof subprotocols !== "string") {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    // Use a secure regex pattern to capture everything immediately following 'access_token'
    const match = subprotocols.match(/access_token\s*,\s*([a-zA-Z0-9._-]+)/);
    const token = match ? match[1] : null;

    if (!token) {
      // If parsing failed to extract the token layout cleanly
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    try {
      // Decode and cryptographically verify the JWT using your OAuth secret key
      const decodedUserContext = jwt.verify(token, JWT_SECRET);

      // Successfully authenticated! Force the protocol switch and hand over the user context
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request, decodedUserContext, subprotocols);
      });
    } catch (error) {
      // Reject connection if the token is expired, altered, or invalid
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
    }
  });

  wss.on(
    "connection",
    (
      ws: WebSocket,
      _request: IncomingMessage,
      userContext: OAuthUserContext,
      clientProtocols: string,
    ) => {
      if (clientProtocols) {
        ws.send(JSON.stringify({ event: "authenticated" }));
      }

      // Completely type-safe context logging. TypeScript knows .sub is a strict string parameter!
      console.log(
        `Secure Subprotocol channel active for user: ${userContext.sub}`,
      );
      console.log(`Connected client application ID: ${userContext.clientId}`);
    },
  );

  wss.on("connection", (ws: WebSocket) => {
    clients.add(ws);
    logger.info("New WebSocket connection established.");

    ws.on("message", async (rawData: string) => {
      try {
        const parsed: unknown = JSON.parse(rawData);
        if (!(parsed && typeof parsed === "object" && "event" in parsed)) {
          ws.send(
            JSON.stringify({ status: "error", message: "Invalid message" }),
          );
          return;
        }

        const message = parsed as SocketEvent;
        logger.info(`Received socket event: ${message.event}`);

        // Adapter to call Express-style controller functions
        const callController = <
          B,
          D = unknown,
          P extends Record<string, unknown> = Record<string, unknown>,
        >(
          handler: SocketHandler<B, D, P>,
          payload?: B,
          params?: P,
        ) =>
          new Promise<D>((resolve, reject) => {
            const req = {
              body: payload ?? ({} as B),
              params: params ?? ({} as P),
              __socketRequest: true,
            } as Request<P, unknown, B> & { __socketRequest?: true };

            const res = {
              status(code: number) {
                return {
                  json(data: D): void {
                    ws.send(JSON.stringify({ status: "ok", code, data }));
                    resolve(data);
                  },
                };
              },
              json(data: D) {
                ws.send(JSON.stringify({ status: "ok", data }));
                resolve(data);
              },
            } as Response;

            const next: NextFunction = (err?: unknown): void => {
              const message = err instanceof Error ? err.message : String(err);
              ws.send(JSON.stringify({ status: "error", message }));
              reject(new Error(message));
            };

            handler(req, res, next);
          });

        // Handle user CRUD via controller methods
        if (message.event === "create_user") {
          const payload = message.payload as { name?: string; email?: string };
          const { name, email } = payload ?? {};
          if (!name || !email) {
            ws.send(
              JSON.stringify({
                status: "error",
                message: "name and email required",
              }),
            );
            return;
          }

          await callController(createUser, {
            name,
            email,
          });

          return;
        }

        if (message.event === "list_users") {
          await callController(getUsers);
          return;
        }

        if (message.event === "get_user") {
          const payload = message.payload as { id?: string } | undefined;
          if (payload && payload.id !== undefined) {
            await callController(getUserById, undefined, {
              id: payload.id,
            });
            return;
          }

          await callController(getUsers);
          return;
        }

        if (message.event === "update_user") {
          const payload = message.payload as
            | { id?: string; name?: string; email?: string }
            | undefined;
          const { id, name, email } = payload ?? {};
          if (!id || !name || !email) {
            ws.send(
              JSON.stringify({
                status: "error",
                message: "id, name and email required",
              }),
            );
            return;
          }

          await callController(updateUser, { name, email }, { id });

          return;
        }

        if (message.event === "patch_user") {
          const payload = message.payload as
            | { id?: string; name?: string; email?: string }
            | undefined;
          const id = payload?.id;
          if (!id) {
            ws.send(
              JSON.stringify({ status: "error", message: "id required" }),
            );
            return;
          }
          const body = { ...(payload ?? {}) };
          delete (body as any).id;

          await callController(patchUser, body, {
            id,
          });

          return;
        }

        if (message.event === "delete_user") {
          const payload = message.payload as { id?: string } | undefined;
          const id = payload?.id;
          if (!id) {
            ws.send(
              JSON.stringify({ status: "error", message: "id required" }),
            );
            return;
          }

          await callController(deleteUser, undefined, {
            id,
          });

          return;
        }

        // Fallback: echo acknowledgement for other events
        ws.send(
          JSON.stringify({ status: "acknowledged", event: message.event }),
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        ws.send(JSON.stringify({ status: "error", message }));
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
      logger.info("WebSocket connection closed.");
    });

    ws.on("error", (error: Error) => {
      logger.error(`WebSocket interface error: ${error.message}`);
    });
  });

  return wss;
};

// Reusable utility to broadcast database updates globally
export const broadcast = (event: string, data: unknown): void => {
  const payload = JSON.stringify({ event, data });
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
};
