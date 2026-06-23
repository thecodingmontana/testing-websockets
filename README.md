# Next.js 16 + Socket.IO — Type-safe real-time setup

A production-ready Socket.IO integration for Next.js 16 App Router with full
TypeScript coverage across **Server Components, API Routes, and Client Components**.

## Architecture

Two entry points coexist:

| Environment | Entry point | What it does |
|---|---|---|
| **Local dev** | `server.ts` | Custom HTTP server booting Next.js + Socket.IO together |
| **Vercel** | `pages/api/socket.js` | Exports raw `http.Server` — Vercel detects it and handles WebSocket upgrades natively |

The client always connects to `/api/socket/socket.io` with `transports: ["websocket"]`.
On Vercel, the path is handled by the Pages Router route. In local dev, the custom
`server.ts` serves it.

## Project structure

```
├── server.ts                        # Custom HTTP server (local dev only)
├── pages/api/socket.js              # Vercel-native Socket.IO endpoint (deployment)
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
├── lib/
│   └── identity.ts                  # Stable per-browser userId (localStorage)
│
├── app/
│   ├── page.tsx                     # Redirects to /chat/general
│   ├── chat/[roomId]/page.tsx       # Server Component — fetches initial users via getIO()
│   └── api/
│       ├── broadcast/route.ts       # POST — push event from server via getIO()
│       └── rooms/[roomId]/route.ts  # GET  — live user list via getIO()
│
└── vercel.json                      # Fluid compute enabled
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

## Deploy to Vercel

```bash
vercel deploy
```

Fluid compute (required for WebSockets) is enabled via `vercel.json`.
On Vercel, `pages/api/socket.js` exports an `http.Server` — Vercel detects this
natively and handles WebSocket upgrades. The `server.ts` file is ignored during
deployment.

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
