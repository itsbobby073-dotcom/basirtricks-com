import { NextResponse } from "next/server";
import { isDbAvailable } from "@/lib/memory/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const userId = new URL(req.url).searchParams.get("userId") || "";
  if (!isDbAvailable()) {
    return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, conversations: [], note: "DB configured nahi — guest history sirf is device par /assistant mein rehti hai." });
  }
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    const mod = await import("@/lib/prisma");
    const prisma: any = (mod as any).prisma;
    const rows = await prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: { messages: { select: { id: true }, take: 1 } },
    });
    return NextResponse.json({
      ok: true,
      mode: "db",
      dbConfigured: true,
      conversations: rows.map((c: any) => ({
        id: c.id,
        title: c.title || "Bina title",
        mode: c.mode || "full",
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        hasMessages: c.messages.length > 0,
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `History load nahi hui: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  if (!isDbAvailable()) {
    return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, note: "DB configured nahi — conversation device par save hogi." });
  }
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    const mod = await import("@/lib/prisma");
    const prisma: any = (mod as any).prisma;
    const c = await prisma.conversation.create({
      data: {
        userId,
        title: typeof body?.title === "string" ? body.title.slice(0, 120) : "New chat",
        mode: typeof body?.mode === "string" ? body.mode.slice(0, 32) : "full",
      },
    });
    return NextResponse.json({ ok: true, mode: "db", conversation: { id: c.id, title: c.title, mode: c.mode } });
  } catch (e: any) {
    const msg = String(e?.message || e);
    if (msg.includes("foreign") || msg.includes("P2003")) {
      return NextResponse.json({ ok: false, error: "Profile DB mein nahi mili — device mode use karo." }, { status: 404 });
    }
    return NextResponse.json({ ok: false, error: `Conversation nahi bani: ${msg.slice(0, 200)}` }, { status: 500 });
  }
}
