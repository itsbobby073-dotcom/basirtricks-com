import { NextResponse } from "next/server";
import { isConfigured } from "@/lib/ai/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const c = isConfigured();
  return NextResponse.json({
    ok: true,
    site: "BasirTricks.com",
    phase: 6,
    ts: new Date().toISOString(),
    ai: {
      // Real env presence (true/false only) — never key values, never fake "connected".
      geminiKeySet: c.gemini,
      claudeKeySet: c.claude,
      primary: c.gemini ? "gemini" : c.claude ? "claude" : null,
      fallback: c.gemini && c.claude ? "claude" : null,
      streaming: c.gemini || c.claude,
    },
    memory: {
      dbConfigured: Boolean(process.env.DATABASE_URL),
      ttlDays: Number(process.env.MEMORY_TTL_DAYS || "180"),
      maxPerUser: Number(process.env.MEMORY_MAX_PER_USER || "100"),
      injectMaxChars: Number(process.env.MEMORY_INJECT_MAX || "1200"),
      unlimited: false,
      note: "Persistent DB + device fallback. No unlimited/lifetime guarantee.",
    },
    rateLimit: { chatPerMin: Number(process.env.RATE_LIMIT_CHAT_PER_MIN || "20"), streamPerMin: Number(process.env.RATE_LIMIT_STREAM_PER_MIN || "10"), note: "In-memory per-instance; use Redis for multi-instance." },
    db: {
      supabaseConfigured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      databaseUrlSet: Boolean(process.env.DATABASE_URL),
    },
  });
}
