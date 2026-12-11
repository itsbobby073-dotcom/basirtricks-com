# Deployment Checklist — BasirTricks.com (NOT deployed yet)

## 1. Supabase (free tier first)
1. supabase.com -> New project.
2. SQL Editor -> paste db/schema.sql -> Run.
3. Settings > API -> copy URL + anon key.

## 2. Vercel (free tier first, basirtricks.com domain later)
1. vercel.com -> Add New Project -> import this repo/folder.
2. Framework: Next.js (auto).
3. Env vars (server-side only):
   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
   DATABASE_URL, DIRECT_URL, GEMINI_API_KEY, ANTHROPIC_API_KEY (optional),
   ADMIN_EMAIL, NEXT_PUBLIC_SITE_URL=https://basirtricks.com,
   RATE_LIMIT_CHAT_PER_MIN=20, RATE_LIMIT_STREAM_PER_MIN=10
4. Deploy. Then smoke: /api/health (phase 6), /assistant chat, /memory, /admin.

## 3. Post-deploy live tests (must pass before "done" claim)
- [ ] /api/health ok:true, phase 6
- [ ] /assistant real Gemini reply (not 503)
- [ ] /memory add/edit/delete
- [ ] /tools + /courses + /live-classes 200
- [ ] Mobile (Android Chrome) mic + TTS
- [ ] Rate limit 429 after 20 chats/min

## Cost notes
- Supabase free, Vercel free, Gemini free tier (1500 req/day) else ~$0.10-1 per 1M tokens.
- Domain basirtricks.com ~$12-15/year. Never put keys in frontend.
