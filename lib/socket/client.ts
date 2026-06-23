import { io, type Socket } from "socket.io-client";
import type * as types from "@/lib/socket/types";

// Typed client socket
export type TypedClientSocket = Socket<
  types.ServerToClientEvents,
  types.ClientToServerEvents
>;

// Connection options
export interface ConnectOptions {
  userId: string;
  username: string;
  /** Defaults to NEXT_PUBLIC_APP_URL or window.location.origin */
  url?: string;
}

let socket: TypedClientSocket | null = null;

/**
 * Connect (or return existing) typed socket.
 * Safe to call multiple times — returns the same instance.
 */
export function connectSocket(options: ConnectOptions): TypedClientSocket {
  if (socket?.connected) return socket;

  const url =
    options.url ??
    process.env.NEXT_PUBLIC_APP_URL ??
    (typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000");

  socket = io(url, {
    // Auth payload → available as socket.handshake.auth on the server
    auth: {
      userId: options.userId,
      username: options.username,
    },
    transports: ["websocket", "polling"],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  }) as TypedClientSocket;

  // Dev logging
  if (process.env.NODE_ENV === "development") {
    socket.on("connect", () => console.log("[socket] connected", socket?.id));
    socket.on("disconnect", (reason) =>
      console.log("[socket] disconnected", reason),
    );
    socket.on("connect_error", (err) =>
      console.error("[socket] error", err.message),
    );
  }

  return socket;
}

/**
 * Get the current socket without creating one.
 * Returns null if connectSocket() has not been called yet.
 */
export function getSocket(): TypedClientSocket | null {
  return socket;
}

/**
 * Disconnect and clear the singleton.
 * Call this on logout or when you want a fresh connection.
 */
export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
