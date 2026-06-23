"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AckResponse,
  ChatMessage,
  RoomUser,
} from "@/lib/socket/types";
import { useSocket } from "@/hooks/use-socket";

interface UseChatOptions {
  roomId: string;
  userId: string;
  username: string;
  initialUsers?: RoomUser[];
}

interface UseChatReturn {
  messages: ChatMessage[];
  users: RoomUser[];
  typingUsers: string[]; // usernames currently typing
  isConnected: boolean;
  isJoined: boolean;
  sendMessage: (text: string) => Promise<ChatMessage>;
  startTyping: () => void;
  stopTyping: () => void;
}

export function useChat({
  roomId,
  userId,
  username,
  initialUsers = [],
}: UseChatOptions): UseChatReturn {
  const { socket, isConnected } = useSocket({ userId, username });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<RoomUser[]>(initialUsers);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isJoined, setIsJoined] = useState(false);

  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Join room when socket connects ────────────────────────────────────────
  useEffect(() => {
    if (!socket || !isConnected) return;

    socket.emit(
      "room:join",
      { roomId, username },
      (res: AckResponse<{ users: RoomUser[]; messages: ChatMessage[] }>) => {
        if (res.ok && res.data) {
          setUsers(res.data.users);
          setMessages(res.data.messages);
          setIsJoined(true);
        } else {
          console.error("[useChat] failed to join room:", res.error);
        }
      },
    );
  }, [socket, isConnected, roomId, username]);

  // ── Event listeners ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const onMessage = (msg: ChatMessage) =>
      setMessages((prev) => [...prev, msg]);

    const onUserJoined = (user: RoomUser) =>
      setUsers((prev) => {
        if (prev.some((u) => u.userId === user.userId)) return prev;
        return [...prev, user];
      });

    const onUserLeft = ({ userId: uid }: { userId: string; roomId: string }) =>
      setUsers((prev) => prev.filter((u) => u.userId !== uid));

    const onUsers = (roomUsers: RoomUser[]) => setUsers(roomUsers);

    const onTyping = ({
      username: uname,
      userId: uid,
    }: {
      username: string;
      userId: string;
      roomId: string;
    }) => {
      if (uid === userId) return; // ignore self
      setTypingUsers((prev) =>
        prev.includes(uname) ? prev : [...prev, uname],
      );
    };

    const onStoppedTyping = ({
      userId: uid,
    }: {
      userId: string;
      roomId: string;
    }) => {
      setUsers((prev) => {
        const user = prev.find((u) => u.userId === uid);
        if (!user) return prev;
        setTypingUsers((t) => t.filter((u) => u !== user.username));
        return prev;
      });
    };

    socket.on("chat:message", onMessage);
    socket.on("room:user_joined", onUserJoined);
    socket.on("room:user_left", onUserLeft);
    socket.on("room:users", onUsers);
    socket.on("user:typing", onTyping);
    socket.on("user:stopped_typing", onStoppedTyping);

    return () => {
      socket.off("chat:message", onMessage);
      socket.off("room:user_joined", onUserJoined);
      socket.off("room:user_left", onUserLeft);
      socket.off("room:users", onUsers);
      socket.off("user:typing", onTyping);
      socket.off("user:stopped_typing", onStoppedTyping);
    };
  }, [socket, userId]);

  // ── Actions ───────────────────────────────────────────────────────────────

  const sendMessage = useCallback(
    (text: string): Promise<ChatMessage> =>
      new Promise((resolve, reject) => {
        if (!socket) return reject(new Error("Socket not connected"));

        socket.emit(
          "chat:send",
          { roomId, text },
          (res: AckResponse<{ message: ChatMessage }>) => {
            if (res.ok && res.data) {
              resolve(res.data.message);
            } else {
              reject(new Error(res.error ?? "Send failed"));
            }
          },
        );
      }),
    [socket, roomId],
  );

  const startTyping = useCallback(() => {
    if (!socket) return;
    socket.emit("user:typing", { roomId });

    // Auto-stop after 3s of no new calls
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit("user:stopped_typing", { roomId });
    }, 3000);
  }, [socket, roomId]);

  const stopTyping = useCallback(() => {
    if (!socket) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    socket.emit("user:stopped_typing", { roomId });
  }, [socket, roomId]);

  return {
    messages,
    users,
    typingUsers,
    isConnected,
    isJoined,
    sendMessage,
    startTyping,
    stopTyping,
  };
}
