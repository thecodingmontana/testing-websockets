"use client";

import { useEffect, useRef, useState } from "react";
import {
  connectSocket,
  type TypedClientSocket,
} from "@/lib/socket/client";

interface UseSocketOptions {
  userId: string;
  username: string;
}

interface UseSocketReturn {
  socket: TypedClientSocket | null;
  isConnected: boolean;
  isConnecting: boolean;
}

export function useSocket({
  userId,
  username,
}: UseSocketOptions): UseSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const socketRef = useRef<TypedClientSocket | null>(null);

  useEffect(() => {
    const socket = connectSocket({ userId, username });
    socketRef.current = socket;

    if (socket.connected) {
      setIsConnected(true);
      setIsConnecting(false);
    }

    const onConnect = () => {
      setIsConnected(true);
      setIsConnecting(false);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onConnectError = () => {
      setIsConnecting(false);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socketRef.current = null;
    };
  }, [userId, username]);

  return {
    socket: socketRef.current,
    isConnected,
    isConnecting,
  };
}
