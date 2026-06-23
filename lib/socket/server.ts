import type * as http from "node:http";
import { Server, type Socket } from "socket.io";
import type * as types from "@/lib/socket/types";

export type TypedIO = Server<
  types.ClientToServerEvents,
  types.ServerToClientEvents,
  types.InterServerEvents,
  types.SocketData
>;

export type TypedSocket = Socket<
  types.ClientToServerEvents,
  types.ServerToClientEvents,
  types.InterServerEvents,
  types.SocketData
>;

// Node.js global to survive HMR in development
declare global {
  var __socketIO: TypedIO | undefined;
}

/**
 * Call this once from the /api/socket route at module load time.
 * Attaches Socket.IO to the HTTP server and registers all event handlers.
 * The server is exported as the route's default — Vercel handles the rest.
 */
export function createIO(httpServer: http.Server): TypedIO {
  if (global.__socketIO) return global.__socketIO;

  const io = new Server<
    types.ClientToServerEvents,
    types.ServerToClientEvents,
    types.InterServerEvents,
    types.SocketData
  >(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      methods: ["GET", "POST"],
    },
    // Prefer WebSocket, fall back to polling (Vercel Fluid Compute supports both)
    transports: ["websocket", "polling"],
  });

  registerHandlers(io);

  global.__socketIO = io;
  return io;
}

/**
 * Retrieve the already-created IO instance.
 * Safe to call from API Routes and Server Actions — throws if called before
 * createIO() (i.e. before the custom server has started).
 */
export function getIO(): TypedIO {
  if (!global.__socketIO) {
    throw new Error(
      "[socket/server] IO not initialised. " +
        "Make sure a WebSocket has connected to /api/socket at least once.",
    );
  }
  return global.__socketIO;
}

// ── In-memory message store (per room, capped at 100) ───────────────────────
const messageStore = new Map<string, types.ChatMessage[]>();

function pushMessage(roomId: string, msg: types.ChatMessage) {
  const existing = messageStore.get(roomId) ?? [];
  existing.push(msg);
  if (existing.length > 100) existing.splice(0, existing.length - 100);
  messageStore.set(roomId, existing);
}

function getMessages(roomId: string): types.ChatMessage[] {
  return messageStore.get(roomId) ?? [];
}

//Event handlers

function registerHandlers(io: TypedIO) {
  io.on("connection", (socket: TypedSocket) => {
    // Pull userId/username injected by middleware (or query param as fallback)
    const userId =
      (socket.handshake.auth.userId as string | undefined) ?? socket.id;
    const username =
      (socket.handshake.auth.username as string | undefined) ??
      `guest_${socket.id.slice(0, 6)}`;

    socket.data.userId = userId;
    socket.data.username = username;

    console.log(`[socket] connected  id=${socket.id} user=${username}`);

    // room:join
    socket.on("room:join", async ({ roomId, username: uname }, ack) => {
      try {
        // Update socket data with the display name the client sent
        socket.data.username = uname;

        await socket.join(roomId);

        // Build current user list for the room
        const sockets = await io.in(roomId).fetchSockets();
        const users = sockets.map((s) => ({
          userId: s.data.userId,
          username: s.data.username,
          joinedAt: new Date().toISOString(),
        }));

        // Tell everyone else in the room someone joined
        socket.to(roomId).emit("room:user_joined", {
          userId,
          username: uname,
          joinedAt: new Date().toISOString(),
        });

        // Send the full user list + message history to the joiner
        const messages = getMessages(roomId);
        ack({ ok: true, data: { users, messages } });
      } catch (err) {
        console.error("[socket] room:join error", err);
        ack({ ok: false, error: "Failed to join room" });
      }
    });

    // room:leave
    socket.on("room:leave", ({ roomId }) => {
      socket.leave(roomId);
      socket.to(roomId).emit("room:user_left", { userId, roomId });
    });

    // chat:send
    socket.on("chat:send", ({ roomId, text }, ack) => {
      try {
        const message = {
          id: crypto.randomUUID(),
          roomId,
          userId,
          username: socket.data.username,
          text: text.trim(),
          sentAt: new Date().toISOString(),
        };

        // Persist, then broadcast to everyone in the room INCLUDING sender
        pushMessage(roomId, message);
        io.to(roomId).emit("chat:message", message);

        ack({ ok: true, data: { message } });
      } catch (err) {
        console.error("[socket] chat:send error", err);
        ack({ ok: false, error: "Failed to send message" });
      }
    });

    // typing indicators
    socket.on("user:typing", ({ roomId }) => {
      socket.to(roomId).emit("user:typing", {
        roomId,
        userId,
        username: socket.data.username,
      });
    });

    socket.on("user:stopped_typing", ({ roomId }) => {
      socket.to(roomId).emit("user:stopped_typing", { userId, roomId });
    });

    // disconnect
    socket.on("disconnect", (reason) => {
      console.log(`[socket] disconnected id=${socket.id} reason=${reason}`);

      // Notify all rooms this socket was in
      socket.rooms.forEach((roomId) => {
        if (roomId !== socket.id) {
          socket.to(roomId).emit("room:user_left", { userId, roomId });
        }
      });
    });
  });
}
