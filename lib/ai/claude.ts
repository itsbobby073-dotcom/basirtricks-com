// Claude (Anthropic) provider — server-side only. Never import from client components.
import type { ChatMessage, ProviderResult } from "./types";
import { estimateTokens, estimateCostUsd } from "./types";

function claudeModel(): string {
  return process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001";
}

function toMessages(messages: ChatMessage[]) {
  // Anthropic: messages = [{ role: "user"|"assistant", content: string }]; system is separate.
  const out: { role: string; content: string }[] = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    // Anthropic requires alternating roles — merge consecutive same-role turns.
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += "\n\n" + m.content;
    else out.push({ role: m.role, content: m.content });
  }
  if (out.length === 0 || out[0].role !== "user") out.unshift({ role: "user", content: "(conversation start)" });
  return out;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

function headers() {
  return {
    "Content-Type": "application/json",
    "x-api-key": process.env.ANTHROPIC_API_KEY || "",
    "anthropic-version": "2023-06-01",
  };
}

export async function callClaude(messages: ChatMessage[], system: string, timeoutMs = 30000): Promise<ProviderResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, provider: "claude", error: "ANTHROPIC_API_KEY not configured" };
  const model = claudeModel();
  const start = Date.now();
  const url = "https://api.anthropic.com/v1/messages";
  const body = {
    model,
    max_tokens: 2048,
    system,
    messages: toMessages(messages),
  };
  try {
    const res = await fetchWithTimeout(url, { method: "POST", headers: headers(), body: JSON.stringify(body) }, timeoutMs);
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, provider: "claude", model, status: res.status, latencyMs, error: txt.slice(0, 400) || `HTTP ${res.status}` };
    }
    const json = (await res.json().catch(() => null)) as any;
    const text = (json?.content || []).filter((b: any) => b?.type === "text").map((b: any) => b.text || "").join("").trim();
    if (!text) return { ok: false, provider: "claude", model, status: 422, latencyMs, error: "Empty response from Claude" };
    const inT = json?.usage?.input_tokens ?? estimateTokens(messages.map((m) => m.content).join(" ") + system);
    const outT = json?.usage?.output_tokens ?? estimateTokens(text);
    return { ok: true, provider: "claude", model, text, latencyMs, inputTokens: inT, outputTokens: outT, estCostUsd: estimateCostUsd("claude", model, inT, outT), raw: { usage: json?.usage || null, stop: json?.stop_reason || null } };
  } catch (e: any) {
    const latencyMs = Date.now() - start;
    const isAbort = e?.name === "AbortError";
    return { ok: false, provider: "claude", model, latencyMs, error: isAbort ? `Timeout after ${timeoutMs}ms` : String(e?.message || e).slice(0, 300) };
  }
}

// Native SSE streaming: POST with stream:true, parse text_delta events.
export async function streamClaude(messages: ChatMessage[], system: string, timeoutMs = 60000): Promise<AsyncGenerator<string, ProviderResult>> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    async function* empty(): AsyncGenerator<string, ProviderResult> { return { ok: false, provider: "claude", error: "ANTHROPIC_API_KEY not configured" }; }
    return empty();
  }
  const model = claudeModel();
  const start = Date.now();
  const body = {
    model,
    max_tokens: 2048,
    system,
    messages: toMessages(messages),
    stream: true,
  };
  async function* gen(): AsyncGenerator<string, ProviderResult> {
    let full = "";
    try {
      const res = await fetchWithTimeout("https://api.anthropic.com/v1/messages", { method: "POST", headers: headers(), body: JSON.stringify(body) }, timeoutMs);
      if (!res.ok || !res.body) {
        const txt = await res.text().catch(() => "");
        return { ok: false, provider: "claude", model, status: res.status, latencyMs: Date.now() - start, error: txt.slice(0, 400) || `HTTP ${res.status}` };
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop() || "";
        for (const evt of events) {
          const line = evt.split("\n").find((l) => l.startsWith("data:"));
          if (!line) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const j = JSON.parse(payload);
            if (j.type === "content_block_delta") {
              const delta = j.delta?.text || "";
              if (delta) { full += delta; yield delta; }
            }
          } catch {}
        }
      }
      if (!full.trim()) return { ok: false, provider: "claude", model, latencyMs: Date.now() - start, error: "Empty stream" };
      const inT = estimateTokens(messages.map((m) => m.content).join(" ") + system);
      const outT = estimateTokens(full);
      return { ok: true, provider: "claude", model, text: full, latencyMs: Date.now() - start, inputTokens: inT, outputTokens: outT, estCostUsd: estimateCostUsd("claude", model, inT, outT) };
    } catch (e: any) {
      return { ok: false, provider: "claude", model, latencyMs: Date.now() - start, error: e?.name === "AbortError" ? `Timeout after ${timeoutMs}ms` : String(e?.message || e).slice(0, 300) };
    }
  }
  return gen();
}
