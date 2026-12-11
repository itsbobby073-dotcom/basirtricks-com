import { NextResponse } from "next/server";
import { isDbAvailable, normalizeLanguage } from "@/lib/memory/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const userId = new URL(req.url).searchParams.get("userId") || "";
  if (!isDbAvailable()) {
    return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, preferredLanguage: "roman_urdu", note: "DB configured nahi — language pref device (localStorage basirtricks_lang_v1) mein save hoti hai." });
  }
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    const mod = await import("@/lib/prisma");
    const prisma: any = (mod as any).prisma;
    const p = await prisma.profile.findUnique({ where: { id: userId } });
    if (!p) return NextResponse.json({ ok: false, error: "Profile nahi mili" }, { status: 404 });
    return NextResponse.json({ ok: true, mode: "db", dbConfigured: true, preferredLanguage: normalizeLanguage(p.preferredLanguage) });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Preference load nahi hue: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  const lang = normalizeLanguage(body?.preferredLanguage);
  if (!isDbAvailable()) {
    return NextResponse.json({ ok: true, mode: "device", dbConfigured: false, preferredLanguage: lang, note: "DB configured nahi — language pref device mein save karo." });
  }
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    const mod = await import("@/lib/prisma");
    const prisma: any = (mod as any).prisma;
    const r = await prisma.profile.updateMany({ where: { id: userId }, data: { preferredLanguage: lang } });
    if (r.count === 0) return NextResponse.json({ ok: false, error: "Profile nahi mili" }, { status: 404 });
    return NextResponse.json({ ok: true, mode: "db", preferredLanguage: lang });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Preference save nahi hue: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}
