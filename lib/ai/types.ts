// Basir AI v2 — core AI types (server-side only).
export type ChatRole = "system" | "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

export type AiProviderId = "gemini" | "claude";

export type ProviderResult = {
  ok: boolean;
  provider?: AiProviderId;
  model?: string;
  text?: string;
  raw?: unknown;
  error?: string;
  status?: number;
  latencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  estCostUsd?: number;
};

export type RouterResult = {
  ok: boolean;
  provider?: AiProviderId;
  model?: string;
  text: string;
  attempts: { provider: AiProviderId; ok: boolean; status?: number; error?: string; latencyMs?: number }[];
  inputTokens?: number;
  outputTokens?: number;
  estCostUsd?: number;
  latencyMs?: number;
  configured: { gemini: boolean; claude: boolean };
};

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil((text || "").length / 4));
}

// Rough cost estimate only. Provider pricing changes — always verify at
// Google AI Studio / Anthropic Console. Used for logs, never for billing claims.
export function estimateCostUsd(provider: AiProviderId, model: string, inputTokens: number, outputTokens: number): number {
  // Per 1M tokens, approx 2026 list prices (verify before production billing decisions):
  // Gemini 2.0 Flash: ~$0.10 in / $0.40 out. Claude Haiku 4.5: ~$1 in / $5 out.
  const table: Record<string, { in: number; out: number }> = {
    "gemini-2.0-flash": { in: 0.10, out: 0.40 },
    "gemini-1.5-flash": { in: 0.075, out: 0.30 },
    "claude-haiku-4-5-20251001": { in: 1.0, out: 5.0 },
    "claude-3-5-haiku-latest": { in: 0.8, out: 4.0 },
  };
  const p = table[model] || (provider === "gemini" ? { in: 0.10, out: 0.40 } : { in: 1.0, out: 5.0 });
  return (inputTokens / 1e6) * p.in + (outputTokens / 1e6) * p.out;
}

export function lastN(messages: ChatMessage[], n = 12): ChatMessage[] {
  if (!Array.isArray(messages)) return [];
  const clean = messages
    .filter((m) => m && typeof m.content === "string" && m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  return clean.slice(-n);
}

export function isConfigured(): { gemini: boolean; claude: boolean } {
  return {
    gemini: Boolean(process.env.GEMINI_API_KEY),
    claude: Boolean(process.env.ANTHROPIC_API_KEY),
  };
}
