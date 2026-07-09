import { createServer } from "http";
import app from "./app.js";
import { initWebSocketServer } from "./socket.js";
import dotenv from "dotenv";
import { logger } from "./middleware/logger.js";

dotenv.config();
const PORT: number = parseInt(process.env.PORT || "5000", 10);

const httpServer = createServer(app);

initWebSocketServer(httpServer);

httpServer.listen(PORT, "0.0.0.0", () => {
  logger.info(
    `TypeScript Server running with WebSockets at ws://localhost:${PORT}/ws`,
  );
});
