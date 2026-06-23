/**
 * app/chat/[roomId]/page.tsx  — Server Component
 *
 * This is a Server Component. It calls getIO() on the server to fetch
 * the live user list for SSR, then passes it to the Client Component.
 *
 * Key point: getIO() works here because server.ts created the singleton
 * before Next.js handled any requests. No client socket is involved.
 */

import { getIO } from "@/lib/socket/server";
import type { RoomUser } from "@/lib/socket/types";
import { ChatRoom } from "@/components/chat-room";

interface PageProps {
  params: Promise<{ roomId: string }>;
}

async function getRoomUsers(roomId: string): Promise<RoomUser[]> {
  try {
    const io = getIO();
    const sockets = await io.in(roomId).fetchSockets();
    return sockets.map((s) => ({
      userId: s.data.userId,
      username: s.data.username,
      joinedAt: new Date().toISOString(),
    }));
  } catch {
    // getIO() throws if called before server.ts initialises (e.g. `next dev` without server.ts)
    return [];
  }
}

export default async function ChatPage({ params }: PageProps) {
  const { roomId } = await params;

  // Fetch server-side — this is a real-time snapshot at request time
  const initialUsers = await getRoomUsers(roomId);

  return (
    <main>
      <ChatRoom roomId={roomId} initialUsers={initialUsers} />
    </main>
  );
}
