// Simple in-memory rate limiter (Phase 6). Per-process, per-IP.
// For multi-instance production use Redis/Upstash later (see docs/DEPLOYMENT.md).
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
export const RATE_LIMIT_CHAT = Number(process.env.RATE_LIMIT_CHAT_PER_MIN || "20");
export const RATE_LIMIT_STREAM = Number(process.env.RATE_LIMIT_STREAM_PER_MIN || "10");
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64) || "unknown";
  return req.headers.get("x-real-ip")?.slice(0, 64) || "unknown";
}
export function checkRateLimit(key: string, limit: number, windowMs = 60000): { ok: boolean; retryAfterMs: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) { buckets.set(key, { count: 1, resetAt: now + windowMs }); return { ok: true, retryAfterMs: 0 }; }
  if (b.count >= limit) return { ok: false, retryAfterMs: b.resetAt - now };
  b.count++; return { ok: true, retryAfterMs: 0 };
}
