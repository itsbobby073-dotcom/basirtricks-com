import { NextResponse } from "next/server";
import { isDbAvailable } from "@/lib/memory/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function prismaClient(): Promise<any | null> {
  if (!isDbAvailable()) return null;
  try {
    const mod = await import("@/lib/prisma");
    return (mod as any).prisma;
  } catch {
    return null;
  }
}

export async function GET(req: Request, ctx: { params: { id: string } }) {
  const prisma = await prismaClient();
  if (!prisma) return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, note: "DB configured nahi." });
  const userId = new URL(req.url).searchParams.get("userId") || "";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    const c = await prisma.conversation.findFirst({
      where: { id: ctx.params.id, userId },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 200 } },
    });
    if (!c) return NextResponse.json({ ok: false, error: "Conversation nahi mili" }, { status: 404 });
    return NextResponse.json({
      ok: true,
      mode: "db",
      conversation: {
        id: c.id,
        title: c.title,
        mode: c.mode,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        messages: c.messages.map((m: any) => ({ id: m.id, role: m.role, content: m.content, provider: m.provider, model: m.model, createdAt: m.createdAt })),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `History load nahi hui: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const prisma = await prismaClient();
  if (!prisma) return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, note: "DB configured nahi — message device par rahega." });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  const content = typeof body?.content === "string" ? body.content.trim().slice(0, 8000) : "";
  const role = body?.role === "assistant" ? "assistant" : body?.role === "system" ? "system" : "user";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  if (!content) return NextResponse.json({ ok: false, error: "content khaali nahi ho sakta" }, { status: 400 });
  try {
    const conv = await prisma.conversation.findFirst({ where: { id: ctx.params.id, userId } });
    if (!conv) return NextResponse.json({ ok: false, error: "Conversation nahi mili" }, { status: 404 });
    const m = await prisma.message.create({
      data: {
        conversationId: ctx.params.id,
        role,
        content,
        provider: typeof body?.provider === "string" ? body.provider.slice(0, 32) : null,
        model: typeof body?.model === "string" ? body.model.slice(0, 64) : null,
      },
    });
    await prisma.conversation.update({ where: { id: ctx.params.id }, data: { updatedAt: new Date() } });
    return NextResponse.json({ ok: true, mode: "db", message: { id: m.id, role: m.role, createdAt: m.createdAt } });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Message save nahi hua: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  const prisma = await prismaClient();
  if (!prisma) return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, note: "DB configured nahi." });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (!userId || !title) return NextResponse.json({ ok: false, error: "userId aur title lazmi hain" }, { status: 400 });
  try {
    const r = await prisma.conversation.updateMany({ where: { id: ctx.params.id, userId }, data: { title } });
    if (r.count === 0) return NextResponse.json({ ok: false, error: "Conversation nahi mili" }, { status: 404 });
    return NextResponse.json({ ok: true, mode: "db", title });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Rename nahi hua: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function DELETE(req: Request, ctx: { params: { id: string } }) {
  const prisma = await prismaClient();
  if (!prisma) return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, note: "DB configured nahi." });
  let body: any = {};
  try { body = await req.json(); } catch { body = {}; }
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    const r = await prisma.conversation.deleteMany({ where: { id: ctx.params.id, userId } });
    if (r.count === 0) return NextResponse.json({ ok: false, error: "Conversation nahi mili" }, { status: 404 });
    return NextResponse.json({ ok: true, mode: "db", deleted: ctx.params.id });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Delete nahi hui: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}
