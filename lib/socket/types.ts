/*
 * Pattern: ServerToClient = events the server emits, client listens
 *          ClientToServer = events the client emits, server listens
 *          InterServer   = events between Socket.IO server instances (scaling)
 *          SocketData    = data attached to each socket (e.g. after auth)
 */

export interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  text: string;
  sentAt: string;
}

export interface RoomUser {
  userId: string;
  username: string;
  joinedAt: string;
}

export interface TypingPayload {
  roomId: string;
  userId: string;
  username: string;
}

export interface JoinRoomPayload {
  roomId: string;
  username: string;
}

export interface LeaveRoomPayload {
  roomId: string;
}

export interface SendMessagePayload {
  roomId: string;
  text: string;
}

// Acknowledgement types (callback responses from the server)
export interface AckResponse<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

// Event Maps

/**
 * Events the SERVER emits → CLIENT listens to
 */
export interface ServerToClientEvents {
  "chat:message": (message: ChatMessage) => void;
  "room:user_joined": (user: RoomUser) => void;
  "room:user_left": (payload: { userId: string; roomId: string }) => void;
  "room:users": (users: RoomUser[]) => void;
  "user:typing": (payload: TypingPayload) => void;
  "user:stopped_typing": (
    payload: Pick<TypingPayload, "userId" | "roomId">,
  ) => void;
  "server:error": (message: string) => void;
}

/**
 * Events the CLIENT emits → SERVER listens to
 */
export interface ClientToServerEvents {
  "room:join": (
    payload: JoinRoomPayload,
    ack: (
      res: AckResponse<{ users: RoomUser[]; messages: ChatMessage[] }>,
    ) => void,
  ) => void;
  "room:leave": (payload: LeaveRoomPayload) => void;
  "chat:send": (
    payload: SendMessagePayload,
    ack: (res: AckResponse<{ message: ChatMessage }>) => void,
  ) => void;
  "user:typing": (payload: Pick<TypingPayload, "roomId">) => void;
  "user:stopped_typing": (payload: Pick<TypingPayload, "roomId">) => void;
}

/**
 * Events between Socket.IO server instances (used when scaling with Redis adapter)
 */
export interface InterServerEvents {
  ping: () => void;
}

/**
 * Data stored on each socket after connection/auth
 */
export interface SocketData {
  userId: string;
  username: string;
}
