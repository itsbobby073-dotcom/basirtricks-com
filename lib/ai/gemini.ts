// Gemini provider — server-side only. Never import from client components.
import type { ChatMessage, ProviderResult } from "./types";
import { estimateTokens, estimateCostUsd } from "./types";

function geminiModel(): string {
  return process.env.GEMINI_MODEL || "gemini-2.0-flash";
}

function toContents(messages: ChatMessage[]) {
  // Gemini API: contents = [{ role: "user"|"model", parts: [{text}] }]
  const contents: { role: string; parts: { text: string }[] }[] = [];
  for (const m of messages) {
    if (m.role === "system") continue; // handled as systemInstruction
    contents.push({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    });
  }
  if (contents.length === 0) contents.push({ role: "user", parts: [{ text: "Hello" }] });
  return contents;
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

export async function callGemini(messages: ChatMessage[], system: string, timeoutMs = 30000): Promise<ProviderResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, provider: "gemini", error: "GEMINI_API_KEY not configured" };
  const model = geminiModel();
  const start = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: toContents(messages),
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  };
  try {
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }, timeoutMs);
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, provider: "gemini", model, status: res.status, latencyMs, error: txt.slice(0, 400) || `HTTP ${res.status}` };
    }
    const json = (await res.json().catch(() => null)) as any;
    const text = json?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text || "").join("")?.trim() || "";
    if (!text) {
      const block = json?.candidateGateMessage || json?.promptFeedback?.blockReason || "";
      return { ok: false, provider: "gemini", model, status: 422, latencyMs, error: block ? `Empty response (${block})` : "Empty response from Gemini" };
    }
    const inT = estimateTokens(messages.map((m) => m.content).join(" ") + system);
    const outT = estimateTokens(text);
    return { ok: true, provider: "gemini", model, text, latencyMs, inputTokens: inT, outputTokens: outT, estCostUsd: estimateCostUsd("gemini", model, inT, outT), raw: { usage: json?.usageMetadata || null } };
  } catch (e: any) {
    const latencyMs = Date.now() - start;
    const isAbort = e?.name === "AbortError";
    return { ok: false, provider: "gemini", model, latencyMs, error: isAbort ? `Timeout after ${timeoutMs}ms` : String(e?.message || e).slice(0, 300) };
  }
}

// Native streaming via generateContent?alt=sse — yields text deltas.
export async function streamGemini(messages: ChatMessage[], system: string, timeoutMs = 60000): Promise<AsyncGenerator<string, ProviderResult>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    async function* empty(): AsyncGenerator<string, ProviderResult> { return { ok: false, provider: "gemini", error: "GEMINI_API_KEY not configured" }; }
    return empty();
  }
  const model = geminiModel();
  const start = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`;
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: toContents(messages),
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  };
  async function* gen(): AsyncGenerator<string, ProviderResult> {
    let full = "";
    try {
      const res = await fetchWithTimeout(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, timeoutMs);
      if (!res.ok || !res.body) {
        const txt = await res.text().catch(() => "");
        return { ok: false, provider: "gemini", model, status: res.status, latencyMs: Date.now() - start, error: txt.slice(0, 400) || `HTTP ${res.status}` };
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          const s = line.trim();
          if (!s.startsWith("data:")) continue;
          const payload = s.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const j = JSON.parse(payload);
            const delta = j?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text || "").join("") || "";
            if (delta) { full += delta; yield delta; }
          } catch {}
        }
      }
      if (!full.trim()) return { ok: false, provider: "gemini", model, latencyMs: Date.now() - start, error: "Empty stream" };
      const inT = estimateTokens(messages.map((m) => m.content).join(" ") + system);
      const outT = estimateTokens(full);
      return { ok: true, provider: "gemini", model, text: full, latencyMs: Date.now() - start, inputTokens: inT, outputTokens: outT, estCostUsd: estimateCostUsd("gemini", model, inT, outT) };
    } catch (e: any) {
      return { ok: false, provider: "gemini", model, latencyMs: Date.now() - start, error: e?.name === "AbortError" ? `Timeout after ${timeoutMs}ms` : String(e?.message || e).slice(0, 300) };
    }
  }
  return gen();
}
