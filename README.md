# CineSync 🎬

Watch any video together in perfect sync. Paste a URL, it downloads automatically, then invite friends to your room and watch together.

## Features

- **Download any video** — YouTube, Telegram public posts, and most video sites via yt-dlp
- **Shared library** — All downloaded videos visible to everyone
- **Watch party rooms** — Create a room, share a 6-character code or link
- **Real-time sync** — Play/pause/seek stays in sync for all participants (Supabase Realtime)
- **Participant list** — See who's watching live with presence tracking
- **Full custom player** — Play, Pause, Skip ±10s, Volume, Subtitles, Playback speed, Fullscreen
- **Multi-language subtitles** — Auto-downloaded and switchable per viewer
- **Delete videos** — Permanently removes from storage and database
- **No passwords** — Just pick a username and start watching

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS |
| Auth | Supabase Anonymous Auth |
| Database | Supabase Postgres |
| File Storage | Supabase Storage |
| Real-time | Supabase Realtime Broadcast + Presence |
| Video Download | Python + yt-dlp + FastAPI on Render.com |
| Deployment | Vercel (frontend) + Render (worker) |

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run these files in order:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_rls.sql`
   - `supabase/migrations/003_realtime.sql`
   - `supabase/setup_storage.sql`
3. Go to **Authentication → Providers** and enable **Anonymous sign-ins**
4. Copy your **Project URL** and **anon key** from Settings → API

### 2. Environment Variables

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
RENDER_WORKER_URL=https://cinesync-worker.onrender.com
RENDER_WORKER_SECRET=your-random-secret
```

### 3. Deploy the Worker (Render)

See `worker/README.md` for step-by-step Render deployment instructions.

### 4. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Deploy to Vercel

```bash
npx vercel
```

Add all environment variables in the Vercel dashboard.

## Environment Variables Reference

| Variable | Where | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + `.env.local` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + `.env.local` | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel + `.env.local` | Supabase service role key (server-only) |
| `RENDER_WORKER_URL` | Vercel + `.env.local` | Your Render worker URL |
| `RENDER_WORKER_SECRET` | Vercel + `.env.local` | Shared secret for worker auth |
| `SUPABASE_URL` | Render | Same as NEXT_PUBLIC_SUPABASE_URL |
| `SUPABASE_SERVICE_KEY` | Render | Same as SUPABASE_SERVICE_ROLE_KEY |
| `WORKER_SECRET` | Render | Same as RENDER_WORKER_SECRET |

## Storage Note

Supabase free tier limits files to **50 MB**. For full-length movies, upgrade to **Supabase Pro** ($25/mo) which raises the limit to **5 GB per file**.

## Project Structure

```
├── app/
│   ├── page.tsx                    # Landing / login page
│   ├── library/                    # Shared video library
│   ├── rooms/                      # Create / join watch party rooms
│   │   └── [roomId]/               # Watch party room page
│   ├── watch/[videoId]/            # Standalone video player
│   └── api/                        # API routes
│       ├── download/start          # Trigger download via worker
│       ├── download/status         # Poll download progress
│       ├── videos/delete           # Delete video + storage
│       ├── videos/signed-url       # Generate signed streaming URLs
│       └── rooms/                  # Create / join / update rooms
├── components/
│   ├── VideoPlayer.tsx             # Custom HTML5 player with all controls
│   ├── WatchPartyClient.tsx        # Full watch party page (client)
│   ├── ParticipantsPanel.tsx       # Live participant list
│   ├── VideoPickerPanel.tsx        # In-room video selector
│   ├── RoomHeader.tsx              # Room name, code, sync button
│   ├── VideoCard.tsx               # Library video card
│   ├── AddVideoForm.tsx            # URL submission form
│   └── Navbar.tsx                  # Top navigation
├── hooks/
│   ├── useWatchParty.ts            # Realtime playback sync
│   ├── usePresence.ts              # Participant presence tracking
│   └── useUser.ts                  # Current user state
├── lib/
│   ├── supabase/                   # Supabase clients (browser/server/admin)
│   ├── format.ts                   # Duration/date formatters
│   └── room-code.ts                # Room code generator
├── supabase/migrations/            # SQL migration files
├── worker/                         # Python FastAPI download worker
│   ├── main.py
│   ├── requirements.txt
│   └── render.yaml
└── types/database.ts               # TypeScript DB types
```
