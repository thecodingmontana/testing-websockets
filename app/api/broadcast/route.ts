/**
 * app/api/broadcast/route.ts
 *
 * Example API Route that uses getIO() to push a socket event server-side.
 * This works because getIO() returns the shared singleton created in server.ts.
 *
 * POST /api/broadcast
 * Body: { roomId: string, text: string, userId: string, username: string }
 *
 * Real-world uses: webhooks, cron jobs, server actions — anything that needs
 * to push to connected clients without a client socket.
 */

import { type NextRequest, NextResponse } from "next/server";
import { getIO } from "@/lib/socket/server";
import type { ChatMessage } from "@/lib/socket/types";

interface BroadcastBody {
  roomId: string;
  text: string;
  userId: string;
  username: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BroadcastBody;
    const { roomId, text, userId, username } = body;

    if (!roomId || !text || !userId || !username) {
      return NextResponse.json(
        {
          ok: false,
          error: "Missing required fields: roomId, text, userId, username",
        },
        { status: 400 },
      );
    }

    const io = getIO(); // ← typed TypedIO — safe, throws if server.ts not running

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      roomId,
      userId,
      username,
      text: text.trim(),
      sentAt: new Date().toISOString(),
    };

    // Push to all clients in the room — no client socket needed
    io.to(roomId).emit("chat:message", message);

    return NextResponse.json({ ok: true, data: { message } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
