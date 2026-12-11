// Structured server logging (Phase 6). Never log API keys, passwords, or full message bodies.
export function logError(event: string, details?: Record<string, unknown>): void {
  try {
    const safe: Record<string, unknown> = {};
    if (details) for (const [k,v] of Object.entries(details)) {
      if (/key|password|token|secret|authorization/i.test(k)) continue;
      safe[k] = typeof v === "string" ? v.slice(0, 300) : v;
    }
    console.error(JSON.stringify({ ts: new Date().toISOString(), level: "error", event, ...safe }));
  } catch {}
}
export function logInfo(event: string): void {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", event }));
}
