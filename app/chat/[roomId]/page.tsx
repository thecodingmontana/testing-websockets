import { ChatRoom } from "@/components/chat-room";
import { getIO } from "@/lib/socket/server";
import type { RoomUser } from "@/lib/socket/types";

interface PageProps {
  params: Promise<{ roomId: string }>;
}

export default async function ChatPage({ params }: PageProps) {
  const { roomId } = await params;

  let initialUsers: RoomUser[] = [];
  try {
    const io = getIO();
    const sockets = await io.in(roomId).fetchSockets();
    initialUsers = sockets.map((s) => ({
      userId: s.data.userId,
      username: s.data.username,
      joinedAt: new Date().toISOString(),
    }));
  } catch {
    // IO not available at build time — client will join fresh
  }

  return (
    <main className="flex flex-1 flex-col h-dvh">
      <ChatRoom roomId={roomId} initialUsers={initialUsers} />
    </main>
  );
}
