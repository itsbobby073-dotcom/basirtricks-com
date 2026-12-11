// POST /api/chat/stream — Basir AI SSE + Phase 4 memory.
// Body: { messages, userId?, conversationId?, preferredLanguage? }
// Deltas provider se hi ate hain; memory only inject hota hai, kabhi fake text nahi.
import { streamWithRouter, notConfiguredText } from "@/lib/ai/router";
import type { ChatMessage } from "@/lib/ai/types";
import { checkRateLimit, clientIp, RATE_LIMIT_STREAM } from "@/lib/security/rate-limit";
import { logError } from "@/lib/security/log";
import { getRelevantMemoryBlock, normalizeLanguage, isDbAvailable } from "@/lib/memory/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validate(body: any): { messages?: ChatMessage[]; error?: string; userId?: string; conversationId?: string; preferredLanguage?: string } {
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
  };
}

export async function POST(req: Request) {
  const rl = checkRateLimit(`stream:${clientIp(req)}`, RATE_LIMIT_STREAM);
  if (!rl.ok) return new Response(JSON.stringify({ type:"error", message:"Too many requests — thodi der baad try karo (rate limit)." }), { status:429, headers:{ "Content-Type":"application/json", "Retry-After": String(Math.ceil(rl.retryAfterMs/1000)) } });
  let body: any;
  try { body = await req.json(); } catch {
    return new Response(JSON.stringify({ type: "error", message: "Invalid JSON body" }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
  const v = validate(body);
  if (v.error) return new Response(JSON.stringify({ type: "error", message: v.error }), { status: 400, headers: { "Content-Type": "application/json" } });

  const lastUser = [...v.messages!].reverse().find((m) => m.role === "user")?.content || "";
  const mem = await getRelevantMemoryBlock(v.userId, lastUser);

  const { gen, providerOrder } = await streamWithRouter({ messages: v.messages!, userId: v.userId, preferredLanguage: v.preferredLanguage, memoryContext: mem.block });

  if (providerOrder.length === 0) {
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ type: "start" })}\n\n`));
        c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ type: "error", message: notConfiguredText(), configured: false, memoryUsed: mem.used, memoryMode: mem.mode })}\n\n`));
        c.close();
      },
    });
    return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" } });
  }

  const stream = new ReadableStream({
    async start(c) {
      const enc = new TextEncoder();
      const send = (o: any) => c.enqueue(enc.encode(`data: ${JSON.stringify(o)}\n\n`));
      send({ type: "start", providers: providerOrder, memoryUsed: mem.used, memoryMode: mem.mode });
      let full = "";
      try {
        let step = await gen.next();
        while (!step.done) {
          full += step.value as string;
          send({ type: "delta", text: step.value });
          step = await gen.next();
        }
        const final = step.value as any;
        if (final?.ok) {
          // Best-effort persistence (non-blocking for stream, fire-and-forget)
          if (v.userId && isDbAvailable() && full.trim()) {
            const msgs = v.messages!;
            const userId = v.userId;
            const conversationId = v.conversationId;
            const replyText = full;
            const provider = final.provider || "ai";
            const model = final.model;
            void (async () => {
              try {
                const mod = await import("@/lib/prisma");
                const prisma: any = (mod as any).prisma;
                let cid = conversationId;
                if (!cid) {
                  const firstUser = msgs.find((m) => m.role === "user")?.content || "New chat";
                  const con = await prisma.conversation.create({ data: { userId, title: firstUser.slice(0, 120) || "New chat", mode: "full" } });
                  cid = con.id;
                }
                const lastU = [...msgs].reverse().find((m) => m.role === "user")?.content;
                if (lastU) await prisma.message.create({ data: { conversationId: cid, role: "user", content: lastU.slice(0, 8000) } });
                await prisma.message.create({ data: { conversationId: cid, role: "assistant", content: replyText.slice(0, 8000), provider, model: model || null } });
                await prisma.conversation.update({ where: { id: cid }, data: { updatedAt: new Date() } });
              } catch {}
            })();
          }
          send({ type: "done", provider: final.provider, model: final.model, usage: { inputTokens: final.inputTokens, outputTokens: final.outputTokens, estCostUsd: final.estCostUsd }, latencyMs: final.latencyMs, memoryUsed: mem.used, memoryMode: mem.mode });
        } else {
          send({ type: "error", message: `AI se jawab nahi mila: ${final?.error || "unknown error"}. Thodi der baad dobara try karo.`, memoryUsed: mem.used, memoryMode: mem.mode });
        }
      } catch (e: any) {
        logError("chat_stream_error", {});
        send({ type: "error", message: `Stream error: ${String(e?.message || e).slice(0, 300)}` });
      } finally {
        c.close();
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" } });
}
