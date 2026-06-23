import { createServer } from "node:http";
import next from "next";
import { parse } from "node:url";
import { createIO } from "./lib/socket/server";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "localhost";
const port = parseInt(process.env.PORT ?? "3000", 10);

async function main() {
  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();

  await app.prepare();

  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url ?? "/", true);
    handle(req, res, parsedUrl);
  });

  // Log upgrade requests for debugging
  httpServer.on("upgrade", (req) => {
    console.log(`[upgrade] ${req.method} ${req.url}`);
  });

  // Attach Socket.IO — must happen BEFORE httpServer.listen()
  const io = createIO(httpServer);

  console.log(`[socket.io] server attached`);

  httpServer.listen(port, hostname, () => {
    console.log(`[next.js]   ready on http://${hostname}:${port}`);
    console.log(`[env]       NODE_ENV=${process.env.NODE_ENV}`);
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log("\n[server] shutting down...");
    io.close(() => {
      httpServer.close(() => process.exit(0));
    });
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((err) => {
  console.error("[server] fatal error", err);
  process.exit(1);
});
