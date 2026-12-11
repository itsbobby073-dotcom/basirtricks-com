// Device-local memory storage (guest mode).
import type { MemoryRow } from "./service";

const KEY = "basirtricks_memories_v1";
const LANG_KEY = "basirtricks_lang_v1";
const MAX = 100;
const TTL_DAYS = 180;

export type DeviceMemory = MemoryRow;

export function listDeviceMemories(): DeviceMemory[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr as DeviceMemory[];
  } catch {
    return [];
  }
}

function saveDevice(list: DeviceMemory[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {}
}

export function isDeviceExpired(m: DeviceMemory): boolean {
  if (m.pinned) return false;
  const ageMs = Date.now() - new Date(m.updatedAt).getTime();
  return ageMs > TTL_DAYS * 24 * 60 * 60 * 1000;
}

export function pruneDeviceExpired(): number {
  const list = listDeviceMemories();
  const live = list.filter((m) => !isDeviceExpired(m));
  const removed = list.length - live.length;
  if (removed > 0) saveDevice(live);
  return removed;
}

export function addDeviceMemory(input: { type: string; text: string; importance?: number; pinned?: boolean; source?: string }): DeviceMemory | { error: string } {
  const text = (input.text || "").trim().slice(0, 500);
  if (!text) return { error: "Memory khaali nahi ho sakti" };
  const list = listDeviceMemories();
  if (list.length >= MAX) return { error: `Memory limit (${MAX}) par hai — purani delete karo.` };
  const row: DeviceMemory = {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? (crypto as any).randomUUID() : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    userId: "device",
    type: input.type || "other",
    text,
    importance: Math.max(1, Math.min(5, input.importance || 1)),
    pinned: Boolean(input.pinned),
    source: input.source || "manual",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  saveDevice([row, ...list]);
  return row;
}

export function updateDeviceMemory(id: string, patch: { text?: string; type?: string; importance?: number; pinned?: boolean }): DeviceMemory | { error: string } {
  const list = listDeviceMemories();
  const i = list.findIndex((m) => m.id === id);
  if (i < 0) return { error: "Memory nahi mili" };
  const next = { ...list[i], ...patch, updatedAt: new Date().toISOString() };
  if (patch.text) next.text = patch.text.trim().slice(0, 500);
  if (!next.text) return { error: "Memory khaali nahi ho sakti" };
  list[i] = next;
  saveDevice(list);
  return next;
}

export function deleteDeviceMemory(id: string): boolean {
  const list = listDeviceMemories().filter((m) => m.id !== id);
  saveDevice(list);
  return true;
}

export function clearDeviceMemories(): void {
  try { localStorage.removeItem(KEY); } catch {}
}

export function getLanguagePref(): string {
  try { return localStorage.getItem(LANG_KEY) || "roman_urdu"; } catch { return "roman_urdu"; }
}

export function setLanguagePref(lang: string): void {
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
}
