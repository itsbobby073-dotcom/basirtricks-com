import { NextResponse } from "next/server";
import {
  isDbAvailable,
  validateMemoryText,
  normalizeType,
  clampImportance,
  dbListMemories,
  dbCreateMemory,
  dbUpdateMemory,
  dbDeleteMemory,
  dbClearMemories,
  pruneExpired,
  MEMORY_TTL_DAYS,
  MEMORY_MAX_PER_USER,
} from "@/lib/memory/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function deviceMode(profileId?: string) {
  return NextResponse.json({
    ok: true,
    mode: "device",
    dbConfigured: false,
    profileId: profileId || null,
    memories: [],
    note: "Database abhi configured nahi — memory device mode mein /memory page par localStorage mein save hogi. DB connect hote hi yehi API account memory degi.",
    retention: { ttlDays: MEMORY_TTL_DAYS, maxPerUser: MEMORY_MAX_PER_USER, unlimited: false },
  });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = (url.searchParams.get("userId") || "").trim();
  if (!isDbAvailable()) return deviceMode(userId || undefined);
  if (!userId) return NextResponse.json({ ok: false, error: "userId query param lazmi hai (DB mode)" }, { status: 400 });
  try {
    const pruned = await pruneExpired(userId).catch(() => 0);
    const memories = await dbListMemories(userId);
    if (!memories) return deviceMode(userId);
    return NextResponse.json({
      ok: true,
      mode: "db",
      dbConfigured: true,
      memories,
      pruned: pruned || 0,
      retention: { ttlDays: MEMORY_TTL_DAYS, maxPerUser: MEMORY_MAX_PER_USER, unlimited: false },
      note: `Memory persistent DB mein hai — limit ${MEMORY_MAX_PER_USER}/user, unpinned TTL ${MEMORY_TTL_DAYS} din. Unlimited memory ka koi wada nahi; user /memory se kabhi bhi edit/delete kar sakta hai.`,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `DB se memories load nahi hui: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  if (!isDbAvailable()) return deviceMode(body?.userId);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  const v = validateMemoryText(body?.text);
  if (!v.ok) return NextResponse.json({ ok: false, error: v.error }, { status: 400 });
  try {
    const created = await dbCreateMemory({
      userId,
      type: normalizeType(body?.type),
      text: v.clean!,
      importance: clampImportance(body?.importance ?? 1),
      pinned: Boolean(body?.pinned),
      source: typeof body?.source === "string" ? body.source.slice(0, 32) : "manual",
    });
    if (!created) return deviceMode(userId);
    return NextResponse.json({ ok: true, mode: "db", memory: created });
  } catch (e: any) {
    const msg = String(e?.message || e);
    if (msg.includes("foreign") || msg.includes("P2003")) {
      return NextResponse.json({ ok: false, error: "Is user ki profile DB mein nahi mili — pehle login/signup hone par profile banti hai. Abhi device mode use karo (/memory)." }, { status: 404 });
    }
    return NextResponse.json({ ok: false, error: `Memory save nahi hui: ${msg.slice(0, 200)}` }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  if (!isDbAvailable()) return deviceMode(body?.userId);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if (!userId || !id) return NextResponse.json({ ok: false, error: "userId aur id lazmi hain" }, { status: 400 });
  if (body?.text !== undefined) {
    const v = validateMemoryText(body.text);
    if (!v.ok) return NextResponse.json({ ok: false, error: v.error }, { status: 400 });
    body.text = v.clean;
  }
  try {
    const updated = await dbUpdateMemory({
      userId,
      id,
      text: body?.text,
      type: body?.type,
      importance: body?.importance,
      pinned: body?.pinned,
    });
    if (!updated) return NextResponse.json({ ok: false, error: "Memory nahi mili" }, { status: 404 });
    return NextResponse.json({ ok: true, mode: "db", memory: updated });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Update nahi hui: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  let body: any = {};
  try { body = await req.json(); } catch { body = {}; }
  if (!isDbAvailable()) return deviceMode(body?.userId);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) return NextResponse.json({ ok: false, error: "userId lazmi hai" }, { status: 400 });
  try {
    if (body?.clearAll) {
      const count = await dbClearMemories(userId);
      return NextResponse.json({ ok: true, mode: "db", deleted: count || 0, clearAll: true });
    }
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) return NextResponse.json({ ok: false, error: "id lazmi hai (ya clearAll: true)" }, { status: 400 });
    const ok = await dbDeleteMemory(userId, id);
    if (!ok) return NextResponse.json({ ok: false, error: "Memory nahi mili" }, { status: 404 });
    return NextResponse.json({ ok: true, mode: "db", deleted: id });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: `Delete nahi hui: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 });
  }
}
