# BasirTricks.com Phase 3 — Basir AI v2 (Technical Notes)

Date: 11 Dec 2026 | Scope: AI provider router + conversation history + streaming | Server-side only

## Architechture
- `lib/ai/types.ts` — types, token/cost estimate (approx), `isConfigured()` reads env presence only.
- `lib/ai/system.ts` — general-purpose system prompt (instruction, not canned answers).
- `lib/ai/gemini.ts` — Gemini REST (`generateContent` + `streamGenerateContent?alt=sse`), `GEMINI_API_KEY` server-only.
- `lib/ai/claude.ts` — Anthropic Messages API (`stream:true` SSE), `ANTHROPIC_API_KEY` server-only.
- `lib/ai/router.ts` — Gemini primary → Claude fallback. Per provider: 1 try + 1 retry on transient (408/429/5xx/timeout/network). Timeout 30s JSON / 60s stream. Usage logged to server console + `ai_usage_logs` (Prisma) when `DATABASE_URL` is set; never crashes chat.
- `app/api/chat/route.ts` — `POST {messages}` → `{reply, provider, model, usage}`. Last 12 messages as context. No keys → honest 503 (not fake). Provider failure → honest 502 + attempts.
- `app/api/chat/stream/route.ts` — SSE `text/event-stream`: `start` → `delta`* → `done` | `error`. Native provider streams; no-token failures fall through to the next provider.
- `app/assistant/page.tsx` — streaming client with JSON fallback, guest history in localStorage (this device), Nayi chat button, quick actions fill a suggestion prompt (never an answer).
- `components/quickSuggestions.ts` — client-safe suggestion prompts. Server system prompt is never imported into client code.
- `app/api/health/route.ts` — `phase: 3`, `ai.geminiKeySet / claudeKeySet` are true/false presence only (no key values, no fake "connected").

## Security
- Keys only as `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` in `.env.local` (server). `components/` + `app/` never read these. `scripts/phase3_checks.py` verifies this + realtime build fails if violated.
- `.env.local` is gitignored. Deploy: set keys as secrets in Vercel env settings, never in repo.

## Honest error UX
- No key configured → 503 with `notConfiguredText()`: "keys add nahi hue, dummy jawab nahi". UI shows the amber error bubble. No fallback to canned text.

## Costs (approx, verify at provider consoles before billing decisions)
- Gemini 2.0 Flash ~$0.10 in / $0.40 out per 1M tokens (free tier exists, limits apply).
- Claude Haiku 4.5 ~$1 in / $5 out per 1M tokens (needs credit balance).
- Estimate in logs is approximate (chars/4 when provider omits counts).

## Test (no real keys needed)
```
python3 scripts/phase3_checks.py
npm run build
npm run start
curl localhost:3000/api/health          # phase:3, geminiKeySet:false
curl -X POST localhost:3000/api/chat -H 'Content-Type: application/json' -d '{"messages":[{"role":"user","content":"Assalamalaikum"}]}'  # honest 503, no fake reply
curl -X POST localhost:3000/api/chat/stream -H 'Content-Type: application/json' -d '{"messages":[{"role":"user","content":"Hello"}]}' # SSE error event
```
With real keys in `.env.local` + restart, `/assistant` gets live streamed replies and `/api/health` flips `geminiKeySet:true`.

## Out of scope (later phases)
- Voice (STT/TTS), long-term memory UI, logged-user DB history (Phase 4-5). Guest localStorage is device-only, stated in UI.
