import { createServer } from "http";
import { existsSync } from "fs";
import app from "./app.js";
import { initWebSocketServer } from "./socket.js";
import dotenv from "dotenv";
import { logger } from "./middleware/logger.js";

dotenv.config();
const PORT: number = parseInt(process.env.PORT || "5000", 10);

const warnOnLikelyInvalidDbHost = () => {
  const dbHost = process.env.DB_HOST?.trim();
  const isContainerizedRuntime = existsSync("/.dockerenv");
  const isLoopbackHost = dbHost === "localhost" || dbHost === "127.0.0.1";

  if (isContainerizedRuntime && isLoopbackHost) {
    logger.warn({
      message:
        "Detected DB_HOST loopback address in a container. Use the Postgres service/container hostname instead (for example: local_postgres_db).",
      dbHost,
    });
  }
};

const httpServer = createServer(app);

initWebSocketServer(httpServer);
warnOnLikelyInvalidDbHost();

httpServer.listen(PORT, "0.0.0.0", () => {
  logger.info(
    `TypeScript Server running with WebSockets at ws://localhost:${PORT}/ws`,
  );
});
