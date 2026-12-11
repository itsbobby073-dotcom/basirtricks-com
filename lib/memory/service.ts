// BasirTricks.com Phase 4 — Long-term Memory service (server-side only).
// Persistent memory with user control. Limits are enforced honestly:
// - Max 100 memories per user, 180-day TTL for unpinned, injection budget 1200 chars.
// DB is optional: bina DATABASE_URL ke gracefully degrade (device mode).
export const MEMORY_TTL_DAYS = Number(process.env.MEMORY_TTL_DAYS || "180");
export const MEMORY_MAX_PER_USER = Number(process.env.MEMORY_MAX_PER_USER || "100");
export const MEMORY_INJECT_MAX = Number(process.env.MEMORY_INJECT_MAX || "1200");
export const MEMORY_INJECT_COUNT = 5;

export type MemoryType = "preference" | "project" | "learning" | "personal" | "other";
export type LanguagePref = "roman_urdu" | "urdu" | "english";
export type MemoryRow = {
  id: string;
  userId: string;
  type: string;
  text: string;
  importance: number;
  pinned: boolean;
  source: string;
  createdAt: string;
  updatedAt: string;
};

const ALLOWED_TYPES: MemoryType[] = ["preference", "project", "learning", "personal", "other"];

export function isDbAvailable(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function normalizeLanguage(p?: string | null): LanguagePref {
  if (p === "urdu" || p === "urdu_script") return "urdu";
  if (p === "english" || p === "en") return "english";
  return "roman_urdu";
}

export function getLanguageInstruction(p?: string | null): string {
  const l = normalizeLanguage(p);
  if (l === "urdu") return "Reply in Urdu (Nastaliq script) unless the user writes in English/Roman Urdu and clearly asks otherwise.";
  if (l === "english") return "Reply in English unless the user writes in Urdu/Roman Urdu and clearly asks otherwise.";
  return "Reply in Roman Urdu by default (mobile-first, simple). If the user writes in Urdu script or English, match their language naturally; Roman Urdu + English mix is fine.";
}

const SENSITIVE_HINTS = [
  "password", "passwd", "api key", "api_key", "apikey", "secret", "otp",
  "cnic", "credit card", "debit card", "bank account", "iban",
  "seed phrase", "private key",
];

export function isSensitive(text: string): boolean {
  const t = (text || "").toLowerCase();
  if (/\+92[\s-]?3\d{2}[\s-]?\d{7}/.test(t)) return true;
  if (/\b\d{13}\b/.test(t)) return true;
  if (/\b\d{4}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4}\b/.test(t)) return true;
  return SENSITIVE_HINTS.some((h) => t.includes(h));
}

export function validateMemoryText(text: unknown): { ok: boolean; error?: string; clean?: string } {
  if (typeof text !== "string") return { ok: false, error: "Memory text string chahiye" };
  const clean = text.trim().slice(0, 500);
  if (!clean) return { ok: false, error: "Memory khaali nahi ho sakti" };
  if (clean.length < 3) return { ok: false, error: "Memory 3+ characters ki ho" };
  if (isSensitive(clean)) return { ok: false, error: "Sensitive info (password/key/card/CNIC/phone) memory mein save nahi hoti — security ke liye blocked hai." };
  return { ok: true, clean };
}

export function normalizeType(t: unknown): MemoryType {
  const s = typeof t === "string" ? t.toLowerCase() : "other";
  return ALLOWED_TYPES.includes(s as MemoryType) ? (s as MemoryType) : "other";
}

export function clampImportance(n: unknown): number {
  const v = typeof n === "number" ? n : parseInt(String(n || "1"), 10);
  if (Number.isNaN(v)) return 1;
  return Math.max(1, Math.min(5, v));
}

function tokenize(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

export function rankMemories(query: string, memories: MemoryRow[], opts?: { limit?: number; maxChars?: number }): MemoryRow[] {
  const limit = opts?.limit ?? MEMORY_INJECT_COUNT;
  const maxChars = opts?.maxChars ?? MEMORY_INJECT_MAX;
  const now = Date.now();
  const qTokens = tokenize(query);
  const scored = memories
    .map((m) => {
      const mTokens = tokenize(m.text + " " + (m.type || ""));
      const overlap = mTokens.filter((t) => qTokens.includes(t)).length;
      const ageDays = (now - new Date(m.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
      const recency = ageDays < 7 ? 2 : ageDays < 30 ? 1 : 0;
      const score = overlap * 3 + (m.importance || 1) + (m.pinned ? 3 : 0) + recency;
      return { m, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.m);
  const picked: MemoryRow[] = [];
  let chars = 0;
  for (const m of scored) {
    if (picked.length >= limit) break;
    if (chars + m.text.length > maxChars && picked.length > 0) break;
    picked.push(m);
    chars += m.text.length;
  }
  return picked;
}

export function buildMemoryContextBlock(memories: MemoryRow[]): string {
  if (!memories.length) return "";
  const lines = memories.map((m, i) => `  ${i + 1}. [${m.type}] ${m.text}`);
  return [
    "KNOWN USER MEMORIES (saved by user, only use if relevant to the current question):",
    ...lines,
    "Rules: use these only when they help answer. Do not invent extra memories. If user asks to forget/edit, guide them to /memory. Do not claim unlimited or permanent memory.",
  ].join("\n");
}

export function isExpired(m: MemoryRow, now = Date.now()): boolean {
  if (m.pinned) return false;
  const ageMs = now - new Date(m.updatedAt).getTime();
  return ageMs > MEMORY_TTL_DAYS * 24 * 60 * 60 * 1000;
}

export function extractCandidatesFromConversation(userTexts: string[]): { text: string; type: MemoryType }[] {
  const out: { text: string; type: MemoryType }[] = [];
  const patterns: { re: RegExp; type: MemoryType }[] = [
    { re: /(mera naam|my name is)/i, type: "personal" },
    { re: /(mujhe .*pasand|i (like|prefer)|meri preference|roman urdu mein jawab)/i, type: "preference" },
    { re: /(mera project|my project|main .*bana raha|main .*kaam kar raha|website bana|video editing seekh)/i, type: "project" },
    { re: /(seekh raha|seekh rahi|learning|daily study|exam)/i, type: "learning" },
    { re: /(yaad karo|remember|note kar lo|save kar lo)/i, type: "other" },
  ];
  for (const raw of userTexts) {
    const t = (raw || "").trim();
    if (!t || t.length < 8 || t.length > 500) continue;
    if (isSensitive(t)) continue;
    for (const p of patterns) {
      if (p.re.test(t)) {
        out.push({ text: t.slice(0, 400), type: p.type });
        break;
      }
    }
  }
  const seen = new Set<string>();
  return out.filter((x) => {
    if (seen.has(x.text)) return false;
    seen.add(x.text);
    return true;
  }).slice(0, 3);
}

async function getPrisma(): Promise<any | null> {
  if (!isDbAvailable()) return null;
  try {
    const mod = await import("../prisma");
    return (mod as any).prisma;
  } catch {
    return null;
  }
}

export async function dbListMemories(userId: string): Promise<MemoryRow[] | null> {
  const prisma = await getPrisma();
  if (!prisma) return null;
  const rows = await prisma.memory.findMany({
    where: { userId },
    orderBy: [{ importance: "desc" }, { updatedAt: "desc" }],
    take: 500,
  });
  return rows.map((r: any) => ({
    id: r.id,
    userId: r.userId,
    type: r.type,
    text: r.text,
    importance: r.importance,
    pinned: Boolean(r.pinned),
    source: r.source || "manual",
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : String(r.updatedAt),
  }));
}

export async function dbCreateMemory(input: { userId: string; type?: string; text: string; importance?: number; pinned?: boolean; source?: string }): Promise<MemoryRow | null> {
  const prisma = await getPrisma();
  if (!prisma) return null;
  const count = await prisma.memory.count({ where: { userId: input.userId } });
  if (count >= MEMORY_MAX_PER_USER) {
    throw new Error(`Memory limit (${MEMORY_MAX_PER_USER}) par hai — purani memory delete ya edit karo.`);
  }
  const r = await prisma.memory.create({
    data: {
      userId: input.userId,
      type: normalizeType(input.type),
      text: input.text,
      importance: clampImportance(input.importance ?? 1),
      pinned: Boolean(input.pinned),
      source: input.source || "manual",
    },
  });
  return {
    id: r.id, userId: r.userId, type: r.type, text: r.text, importance: r.importance,
    pinned: Boolean(r.pinned), source: r.source || "manual",
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : String(r.updatedAt),
  };
}

export async function dbUpdateMemory(input: { userId: string; id: string; text?: string; type?: string; importance?: number; pinned?: boolean }): Promise<MemoryRow | null> {
  const prisma = await getPrisma();
  if (!prisma) return null;
  const data: any = {};
  if (input.text) data.text = input.text;
  if (input.type) data.type = normalizeType(input.type);
  if (input.importance !== undefined) data.importance = clampImportance(input.importance);
  if (input.pinned !== undefined) data.pinned = Boolean(input.pinned);
  const r = await prisma.memory.updateMany({ where: { id: input.id, userId: input.userId }, data });
  if (r.count === 0) return null;
  const one = await prisma.memory.findFirst({ where: { id: input.id, userId: input.userId } });
  if (!one) return null;
  return {
    id: one.id, userId: one.userId, type: one.type, text: one.text, importance: one.importance,
    pinned: Boolean(one.pinned), source: one.source || "manual",
    createdAt: one.createdAt instanceof Date ? one.createdAt.toISOString() : String(one.createdAt),
    updatedAt: one.updatedAt instanceof Date ? one.updatedAt.toISOString() : String(one.updatedAt),
  };
}

export async function dbDeleteMemory(userId: string, id: string): Promise<boolean | null> {
  const prisma = await getPrisma();
  if (!prisma) return null;
  const r = await prisma.memory.deleteMany({ where: { id, userId } });
  return r.count > 0;
}

export async function dbClearMemories(userId: string): Promise<number | null> {
  const prisma = await getPrisma();
  if (!prisma) return null;
  const r = await prisma.memory.deleteMany({ where: { userId } });
  return r.count;
}

export async function pruneExpired(userId: string): Promise<number | null> {
  const prisma = await getPrisma();
  if (!prisma) return null;
  const cutoff = new Date(Date.now() - MEMORY_TTL_DAYS * 24 * 60 * 60 * 1000);
  const r = await prisma.memory.deleteMany({ where: { userId, pinned: false, updatedAt: { lt: cutoff } } });
  return r.count;
}

export async function getRelevantMemoryBlock(userId: string | undefined, query: string): Promise<{ block: string; used: number; mode: "db" | "device" }> {
  if (!userId || !isDbAvailable()) return { block: "", used: 0, mode: "device" };
  try {
    const all = await dbListMemories(userId);
    if (!all) return { block: "", used: 0, mode: "device" };
    const live = all.filter((m) => !isExpired(m));
    if (live.length < all.length) {
      void pruneExpired(userId).catch(() => {});
    }
    const ranked = rankMemories(query, live);
    return { block: buildMemoryContextBlock(ranked), used: ranked.length, mode: "db" };
  } catch {
    return { block: "", used: 0, mode: "device" };
  }
}
