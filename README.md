# Next.js 16 + Socket.IO — Type-safe real-time setup

A production-ready Socket.IO integration for Next.js 16 App Router with full
TypeScript coverage across **Server Components, API Routes, and Client Components**.

## Project structure

```
├── server.ts                        # Custom HTTP server — boots Next.js + Socket.IO
│
├── lib/socket/
│   ├── types.ts                     # ← SINGLE SOURCE OF TRUTH for all events & payloads
│   ├── server.ts                    # Typed IO singleton (server-side only)
│   ├── client.ts                    # Typed socket client (client-side only)
│   └── index.ts                     # Barrel re-export
│
├── hooks/
│   ├── use-socket.ts                # Low-level: connection lifecycle
│   └── use-chat.ts                  # High-level: join room, messages, typing
│
├── components/
│   └── chat-room.tsx                # "use client" — consumes useChat
│
└── app/
    ├── page.tsx                     # Redirects to /chat/general
    ├── chat/[roomId]/page.tsx       # Server Component — calls getIO() for SSR
    └── api/
        ├── broadcast/route.ts       # POST — push event from server via getIO()
        └── rooms/[roomId]/route.ts  # GET  — live user list via getIO()
```

## How to use `getIO()` anywhere on the server

```ts
// In a Server Component
import { getIO } from "@/lib/socket/server"

const io = getIO()
const sockets = await io.in("general").fetchSockets()

// In an API Route / Server Action
io.to("general").emit("chat:message", message)
```

## How to use the typed client in a Client Component

```tsx
"use client"
import { useChat } from "@/hooks/use-chat"

const { messages, sendMessage, startTyping } = useChat({
  roomId: "general",
  userId: session.user.id,
  username: session.user.name,
})
```

## Adding a new event (the correct workflow)

1. **Add the payload type** in `lib/socket/types.ts`
2. **Add to the event map** (`ServerToClientEvents` or `ClientToServerEvents`)
3. **Handle on server** in `lib/socket/server.ts` → `registerHandlers()`
4. **Emit/listen on client** — TypeScript will enforce the correct payload

## Getting started

```bash
npm install
npm run dev      # runs tsx watch server.ts
```

Visit: http://localhost:3000/chat/general

## Production

```bash
npm run build
# Then compile server.ts with tsc or esbuild, then:
node dist/server.js
```

On **Vercel** (WebSocket public beta as of June 2026): deploy normally.
The `server.ts` custom server pattern works with Vercel's Fluid Compute.

For **Redis adapter** (multi-instance scaling):
```bash
npm install @socket.io/redis-adapter ioredis
```
Then in `lib/socket/server.ts`:
```ts
import { createAdapter } from "@socket.io/redis-adapter"
import { Redis } from "ioredis"
const pub = new Redis(process.env.REDIS_URL!)
const sub = pub.duplicate()
io.adapter(createAdapter(pub, sub))
```
