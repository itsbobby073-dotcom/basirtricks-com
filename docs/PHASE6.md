# Phase 6 — Production Hardening

**Done**
- Security headers (CSP, nosniff, DENY frame, Referrer, Permissions-Policy), poweredByHeader off, compress on.
- Rate limiting in-memory per-IP: chat 20/min, stream 10/min (429 + Retry-After). Multi-instance: move to Redis/Upstash.
- Structured error logging without secrets (lib/security/log.ts). Keys server-side only; health exposes booleans only.
- Mobile viewport export, image formats AVIF/WebP, no unoptimized <img> (zero <img> tags in app/components).
- Validation: chat/stream 400 on bad input, 8000 char/msg, 50 msgs max; admin APIs honest 503 without DB.

**Test**
- 2026-12-11 build PASS, smoke 200s, 429 verified after limit, 400 validation, health phase 6.

**Pending (needs Basir)**
- Supabase keys + run db/schema.sql; Gemini key in deployed env; Vercel deploy; mobile real-device mic test.
- No fake completion claims: live AI/DB/deploy remain pending until env set + live smoke passes.
