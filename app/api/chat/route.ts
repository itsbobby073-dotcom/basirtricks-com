// POST /api/chat — Basir AI v2 + Phase 4 memory.
// Body: { messages, userId?, conversationId?, preferredLanguage?, saveMemory? }
// Last 12 messages context + relevant memory injection + best-effort conv persistence.
import { NextResponse } from "next/server";
import { chatWithRouter, notConfiguredText } from "@/lib/ai/router";
import type { ChatMessage } from "@/lib/ai/types";
import { checkRateLimit, clientIp, RATE_LIMIT_CHAT } from "@/lib/security/rate-limit";
import { logError } from "@/lib/security/log";
import { getRelevantMemoryBlock, normalizeLanguage, dbListMemories, dbCreateMemory, isDbAvailable, extractCandidatesFromConversation } from "@/lib/memory/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validate(body: any): { messages?: ChatMessage[]; error?: string; userId?: string; conversationId?: string; preferredLanguage?: string; saveMemory?: boolean } {
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return { error: "messages array required hai (kam az kam 1 message)" };
  }
  const msgs: ChatMessage[] = [];
  for (const m of body.messages) {
    if (!m || typeof m.content !== "string") return { error: "har message mein content string lazmi hai" };
    const role = m.role === "assistant" ? "assistant" : m.role === "system" ? "system" : "user";
    const content = m.content.trim();
    if (!content) continue;
    if (content.length > 8000) return { error: "ek message 8000 characters se bara nahi ho sakta" };
    msgs.push({ role, content });
  }
  if (msgs.length === 0) return { error: "khaali messages — pehle kuch likho" };
  if (msgs.length > 50) return { error: "ek waqt mein 50 messages se zyada nahi" };
  return {
    messages: msgs,
    userId: typeof body.userId === "string" ? body.userId.slice(0, 64) : undefined,
    conversationId: typeof body.conversationId === "string" ? body.conversationId.slice(0, 64) : undefined,
    preferredLanguage: normalizeLanguage(body.preferredLanguage),
    saveMemory: body.saveMemory === true,
  };
}

async function persistConversation(userId: string | undefined, conversationId: string | undefined, msgs: ChatMessage[], reply: string, provider: string, model?: string): Promise<string | undefined> {
  if (!userId || !isDbAvailable()) return conversationId;
  try {
    const mod = await import("@/lib/prisma");
    const prisma: any = (mod as any).prisma;
    let cid = conversationId;
    if (!cid) {
      const firstUser = msgs.find((m) => m.role === "user")?.content || "New chat";
      const c = await prisma.conversation.create({ data: { userId, title: firstUser.slice(0, 120) || "New chat", mode: "full" } });
      cid = c.id;
    } else {
      const conv = await prisma.conversation.findFirst({ where: { id: cid, userId } });
      if (!conv) return cid;
    }
    const lastUser = [...msgs].reverse().find((m) => m.role === "user")?.content;
    if (lastUser) await prisma.message.create({ data: { conversationId: cid, role: "user", content: lastUser.slice(0, 8000) } });
    await prisma.message.create({ data: { conversationId: cid, role: "assistant", content: reply.slice(0, 8000), provider, model: model || null } });
    await prisma.conversation.update({ where: { id: cid }, data: { updatedAt: new Date() } });
    return cid;
  } catch {
    return conversationId;
  }
}

export async function POST(req: Request) {
  const rl = checkRateLimit(`chat:${clientIp(req)}`, RATE_LIMIT_CHAT);
  if (!rl.ok) return NextResponse.json({ ok:false, error:"Too many requests — thodi der baad try karo (rate limit)." }, { status:429, headers:{ "Retry-After": String(Math.ceil(rl.retryAfterMs/1000)) } });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 }); }
  const v = validate(body);
  if (v.error) return NextResponse.json({ ok: false, error: v.error }, { status: 400 });

  const messages = v.messages!;
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  const mem = await getRelevantMemoryBlock(v.userId, lastUser);

  const r = await chatWithRouter({ messages, userId: v.userId, preferredLanguage: v.preferredLanguage, memoryContext: mem.block });

  if (!r.ok) {
    if (!r.configured.gemini && !r.configured.claude) {
      return NextResponse.json({ ok: false, configured: false, error: notConfiguredText(), attempts: r.attempts, memoryUsed: mem.used, memoryMode: mem.mode }, { status: 503 });
    }
    logError("chat_provider_failed", { attempts: r.attempts.length });
    const lastErr = r.attempts[r.attempts.length - 1]?.error || "AI providers se jawab nahi mila";
    return NextResponse.json({ ok: false, configured: r.configured, error: `AI se jawab nahi mila: ${lastErr}. Thodi der baad dobara try karo.`, attempts: r.attempts, memoryUsed: mem.used, memoryMode: mem.mode }, { status: 502 });
  }

  const cid = await persistConversation(v.userId, v.conversationId, messages, r.text, r.provider || "ai", r.model);

  let autoSaved = 0;
  if (v.saveMemory && v.userId && isDbAvailable()) {
    try {
      const userTexts = messages.filter((m) => m.role === "user").map((m) => m.content);
      const cands = extractCandidatesFromConversation(userTexts);
      const existing = (await dbListMemories(v.userId)) || [];
      for (const c of cands) {
        if (existing.some((e) => e.text === c.text)) continue;
        await dbCreateMemory({ userId: v.userId, type: c.type, text: c.text, source: "chat" });
        autoSaved++;
      }
    } catch {}
  }

  return NextResponse.json({
    ok: true, reply: r.text, provider: r.provider || "ai", model: r.model, attempts: r.attempts,
    usage: { inputTokens: r.inputTokens, outputTokens: r.outputTokens, estCostUsd: r.estCostUsd },
    latencyMs: r.latencyMs, conversationId: cid, memoryUsed: mem.used, memoryMode: mem.mode,
    autoSaved, preferredLanguage: v.preferredLanguage || "roman_urdu",
  });
}
