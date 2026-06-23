"use client";

import { useChat } from "@/hooks/use-chat";
import { getOrCreateIdentity } from "@/lib/identity";
import { useCallback, useRef, useState } from "react";

import type { RoomUser } from "@/lib/socket/types";

interface ChatRoomProps {
  roomId: string;
  initialUsers?: RoomUser[];
}

export function ChatRoom({ roomId, initialUsers }: ChatRoomProps) {
  const [identity] = useState(getOrCreateIdentity);
  const { userId, username } = identity;

  const {
    messages,
    users,
    typingUsers,
    isConnected,
    isJoined,
    sendMessage,
    startTyping,
    stopTyping,
  } = useChat({ roomId, userId, username, initialUsers });

  const [input, setInput] = useState("");
  const listRef = useRef<HTMLOListElement>(null);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim()) return;
      setInput("");
      try {
        await sendMessage(input.trim());
      } catch (err) {
        console.error("send failed", err);
      }
    },
    [input, sendMessage],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e);
        return;
      }
      startTyping();
    },
    [handleSubmit, startTyping],
  );

  return (
    <div className="flex flex-1 flex-col h-full max-h-dvh">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold">#{roomId}</span>
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              isConnected ? "bg-green-500" : "bg-red-500"
            }`}
          />
          <span className="text-xs text-zinc-500">
            {isConnected ? "connected" : "disconnected"}
          </span>
        </div>
        <div className="flex items-center gap-1 text-sm text-zinc-500">
          <span>{users.length}</span>
          <span>online</span>
        </div>
      </header>

      {/* Messages */}
      <ol
        ref={listRef}
        className="flex-1 overflow-y-auto px-4 py-2 space-y-1"
      >
        {!isJoined && (
          <li className="text-center text-zinc-400 text-sm py-8">
            Joining room...
          </li>
        )}
        {messages.map((msg) => (
          <li
            key={msg.id}
            className={`flex ${msg.userId === userId ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[70%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                msg.userId === userId
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-100 dark:bg-zinc-800"
              }`}
            >
              {msg.userId !== userId && (
                <p className="text-xs font-medium text-zinc-500 mb-0.5">
                  {msg.username}
                </p>
              )}
              <p>{msg.text}</p>
            </div>
          </li>
        ))}
        {typingUsers.length > 0 && (
          <li className="text-xs text-zinc-400 italic px-1">
            {typingUsers.join(", ")} typing...
          </li>
        )}
      </ol>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-zinc-200 dark:border-zinc-800 px-4 py-3 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={stopTyping}
          placeholder="Type a message..."
          disabled={!isJoined}
          className="flex-1 rounded-full border border-zinc-300 dark:border-zinc-700 bg-transparent px-4 py-2 text-sm outline-none focus:border-blue-500 disabled:opacity-40"
        />
        <button
          type="submit"
          disabled={!input.trim() || !isJoined}
          className="rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
