// Basir AI router — modular provider layer (server-side only).
// Order: Gemini (primary) -> Claude (fallback). Each provider gets 1 retry on
// transient failures (5xx / 429 / network / timeout). Never returns fake text.
import type { ChatMessage, RouterResult, AiProviderId } from "./types";
import { isConfigured, lastN } from "./types";
import { buildSystemPrompt } from "./system";
import { callGemini, streamGemini } from "./gemini";
import { callClaude, streamClaude } from "./claude";

const TIMEOUT_MS = 30000;
const STREAM_TIMEOUT_MS = 60000;
const TRANSIENT = new Set([408, 425, 429, 500, 502, 503, 504, 529]);

function isTransient(status?: number, error?: string): boolean {
  if (status && TRANSIENT.has(status)) return true;
  const e = (error || "").toLowerCase();
  return e.includes("timeout") || e.includes("fetch failed") || e.includes("network") || e.includes("socket");
}

async function logUsage(entry: {
  provider: string; model?: string; inputTokens?: number; outputTokens?: number;
  status?: string; error?: string; userId?: string;
}) {
  // Best-effort. Server log always; DB write only when DATABASE_URL exists.
  // Never crashes the chat path.
  const line = { ...entry, ts: new Date().toISOString() };
  try { console.log("[ai_usage]", JSON.stringify(line)); } catch {}
  if (!process.env.DATABASE_URL) return;
  try {
    // Dynamic import avoids build-time PrismaClient init when DB is not configured.
    const mod = await import("../prisma");
    const prisma: any = (mod as any).prisma;
    await prisma.aiUsageLog.create({
      data: {
        provider: entry.provider,
        model: entry.model || null,
        inputTokens: entry.inputTokens ?? null,
        outputTokens: entry.outputTokens ?? null,
        status: entry.status || null,
        error: entry.error || null,
        userId: entry.userId || undefined,
      },
    });
  } catch (e: any) {
    try { console.warn("[ai_usage] DB write failed:", String(e?.message || e).slice(0, 200)); } catch {}
  }
}

export async function chatWithRouter(input: {
  messages: ChatMessage[];
  userId?: string;
  preferredLanguage?: string;
  memoryContext?: string;
}): Promise<RouterResult> {
  const history = lastN(input.messages, 12);
  const system = buildSystemPrompt({ preferredLanguage: input.preferredLanguage, memoryContext: input.memoryContext });
  const configured = isConfigured();
  if (!configured.gemini && !configured.claude) {
    return {
      ok: false,
      text: "",
      attempts: [],
      configured,
      latencyMs: 0,
    };
  }
  const attempts: RouterResult["attempts"] = [];
  const startAll = Date.now();
  const order: AiProviderId[] = [];
  if (configured.gemini) order.push("gemini");
  if (configured.claude) order.push("claude");

  for (const provider of order) {
    // 1 initial try + up to 1 retry on transient errors
    for (let attempt = 1; attempt <= 2; attempt++) {
      const r = provider === "gemini"
        ? await callGemini(history, system, TIMEOUT_MS)
        : await callClaude(history, system, TIMEOUT_MS);
      attempts.push({ provider, ok: !!r.ok, status: r.status, error: r.error, latencyMs: r.latencyMs });
      if (r.ok && r.text) {
        void logUsage({ provider, model: r.model, inputTokens: r.inputTokens, outputTokens: r.outputTokens, status: "ok", userId: input.userId });
        return {
          ok: true, provider, model: r.model, text: r.text, attempts, configured,
          inputTokens: r.inputTokens, outputTokens: r.outputTokens, estCostUsd: r.estCostUsd,
          latencyMs: Date.now() - startAll,
        };
      }
      void logUsage({ provider, model: r.model, inputTokens: r.inputTokens, outputTokens: r.outputTokens, status: "failed", error: r.error, userId: input.userId });
      const transient = isTransient(r.status, r.error);
      if (!transient || attempt === 2) break;
      // small backoff before retry (600ms)
      await new Promise((s) => setTimeout(s, 600));
    }
    // fall through to next provider
  }

  return { ok: false, text: "", attempts, configured, latencyMs: Date.now() - startAll };
}

// Streaming variant: picks the first configured provider and yields deltas.
// If native streaming fails before any token, falls back to the next provider's
// native streaming. Returns final ProviderResult as generator return value.
export async function streamWithRouter(input: {
  messages: ChatMessage[];
  userId?: string;
  preferredLanguage?: string;
  memoryContext?: string;
}): Promise<{ gen: AsyncGenerator<string, import("./types").ProviderResult>; providerOrder: AiProviderId[] }> {
  const history = lastN(input.messages, 12);
  const system = buildSystemPrompt({ preferredLanguage: input.preferredLanguage, memoryContext: input.memoryContext });
  const configured = isConfigured();
  const order: AiProviderId[] = [];
  if (configured.gemini) order.push("gemini");
  if (configured.claude) order.push("claude");

  async function* combined(): AsyncGenerator<string, import("./types").ProviderResult> {
    let lastErr: string | undefined;
    const attempts: any[] = [];
    for (const provider of order) {
      let sawToken = false;
      const inner = provider === "gemini"
        ? await streamGemini(history, system, STREAM_TIMEOUT_MS)
        : await streamClaude(history, system, STREAM_TIMEOUT_MS);
      let step = await inner.next();
      while (!step.done) {
        sawToken = true;
        yield step.value as string;
        step = await inner.next();
      }
      const final = step.value as import("./types").ProviderResult;
      attempts.push({ provider, ok: !!final?.ok, error: final?.error });
      if (final?.ok && final.text) {
        void logUsage({ provider, model: final.model, inputTokens: final.inputTokens, outputTokens: final.outputTokens, status: "ok", userId: input.userId });
        return final;
      }
      lastErr = final?.error;
      void logUsage({ provider, model: final?.model, status: "failed", error: final?.error, userId: input.userId });
      if (sawToken) {
        // Partial text already sent — cannot cleanly fallback. Report error.
        return { ok: false, provider, error: lastErr || "Stream interrupted" };
      }
      // No token yet: try next provider.
    }
    return { ok: false, error: lastErr || "No AI provider configured" };
  }

  return { gen: combined(), providerOrder: order };
}

export function notConfiguredText() {
  return "Basir AI ka backend abhi configure nahi hai — server par GEMINI_API_KEY (aur optionally ANTHROPIC_API_KEY) `.env.local` mein add nahi hua. Isliye main abhi dummy jawab nahi de sakta. Basir se kaho ke keys add karke site restart kare, phir main real AI jawab dunga.";
}
