# Phase 4 — Long-term Memory (BasirTricks.com)

Status: done (local, no deploy). Build PASS, smoke PASS.

## Done
- Memory CRUD: `/memory` page — add / edit / pin / importance 1-5 / delete / clear-all / export JSON.
- Two modes: DB (Prisma + Supabase/Neon) when `DATABASE_URL` set; device (localStorage) otherwise. API reports mode honestly, never fake DB success.
- APIs: `GET/POST/PATCH/DELETE /api/memories`, `GET/POST /api/conversations`, `GET/POST/PATCH/DELETE /api/conversations/[id]`, `GET/PUT /api/preferences`.
- AI injection: `/api/chat` + `/api/chat/stream` call `getRelevantMemoryBlock(userId, lastUserMessage)` before provider call; block goes into system prompt; response carries `memoryUsed` + `memoryMode`.
- Conversation persistence: best-effort save of user + assistant turn into `conversations/messages` when DB available; never blocks chat (try/catch).
- Auto-save candidates: only when client sends explicit `saveMemory: true` (default off). Pattern-based, max 3, deduped. Sensitive info blocked (password/key/OTP/CNIC/phone/card).
- Language preference: `roman_urdu` (default) / `urdu` / `english`; stored in Profile when DB, else localStorage `basirtricks_lang_v1`; assistant + `/memory` use same key.
- Retention: max 100/user, unpinned TTL 180 days (auto-pruned on read), injection budget 5 memories + 1200 chars, keyword-overlap ranking (+ importancce/pinned/recency). No unlimited/lifetime claim anywhere in UI or API notes.
- Schema: `db/schema.sql` Phase 4 block (pinned/source columns, indexes, RLS) + `prisma/schema.prisma` Memory (pinned/source, 3 indexes, Profile relation, `preferredLanguage` on Profile).
- Header nav + dashboard card point to `/memory`. `/api/health` reports phase 4 + memory block (ttl/max/injectChars/unlimited:false).
- Assistant page (Phase 4 patch): language buttons, `basir_user_id` passed to chat APIs, `memoryUsed` note under chat.

## Build / smoke (local)
- `pnpm run build` PASS — 30 routes incl. `/memory`, `/api/memories`, `/api/conversations`, `/api/conversations/[id]`, `/api/preferences` (types fixed: `r.provider || "ai"`).
- Local `pnpm run start` (port 3100): `/api/health` phase 4 + memory block; `GET /api/memories` device mode; `POST /api/memories` device mode (no crash); `GET /api/conversations` + `GET /api/preferences` device mode; chat validation 400 on empty; chat without keys → honest 503 with `memoryUsed:0`; pages `/memory /assistant /dashboard /` all 200.

## Pending (needs Basir / real infra)
- Supabase project + `DATABASE_URL`/`DIRECT_URL` + `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` — tab DB connect hota hai, DB mode live hota hai. `db/schema.sql` run karna hai.
- Real Gemini/Claude keys in `.env.local` (server-side only) to verify injection end-to-end (memory actually changing AI answer).
- Lesson video URLs + real course content (Phase 2 debt, unchanged).

## Tumhara kaam
- Supabase account (free) banao → mujhe URL/keys do, main schema/migration guide de dunga. Keys kabhi chat mein paste mat karo — secure form use karo.
- Gemini key (already wallet mein secured hai) + optional Anthropic key `.env.local` mein add karne do, phir main live chat + memory test karunga.
- Abhi kuch nahi — paid/deploy nahi kia, kal ka git untouched.
