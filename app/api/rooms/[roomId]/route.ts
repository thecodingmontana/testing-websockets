import { type NextRequest, NextResponse } from "next/server";
import { getIO } from "@/lib/socket/server";

interface RouteParams {
  params: Promise<{ roomId: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { roomId } = await params;
    const io = getIO();
    const sockets = await io.in(roomId).fetchSockets();
    const users = sockets.map((s) => ({
      userId: s.data.userId,
      username: s.data.username,
      joinedAt: new Date().toISOString(),
    }));
    return NextResponse.json({ ok: true, data: { users } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
