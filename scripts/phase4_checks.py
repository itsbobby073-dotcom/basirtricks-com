"""Phase 4 checks — file presence + retention constants (no secrets, no network)."""
import os, sys
ROOT = os.path.join(os.path.dirname(__file__), "..")
CHECKS = [
    ("lib/memory/service.ts", ["MEMORY_TTL_DAYS", "MEMORY_MAX_PER_USER", "MEMORY_INJECT_MAX", "getRelevantMemoryBlock", "isSensitive", "buildMemoryContextBlock"]),
    ("lib/memory/storage-client.ts", ["basirtricks_memories_v1", "basirtricks_lang_v1", "addDeviceMemory"]),
    ("app/memory/page.tsx", ["Meri Memories", "localStorage", "api/memories", "api/preferences"]),
    ("app/api/memories/route.ts", ["validateMemoryText", "dbCreateMemory", "mode", "device"]),
    ("app/api/conversations/route.ts", ["prisma.conversation", "mode"]),
    ("app/api/conversations/[id]/route.ts", ["prisma.message", "prisma.conversation"]),
    ("app/api/preferences/route.ts", ["normalizeLanguage", "preferredLanguage"]),
    ("app/api/chat/route.ts", ["getRelevantMemoryBlock", "memoryUsed", "persistConversation"]),
    ("app/api/chat/stream/route.ts", ["getRelevantMemoryBlock", "memoryUsed", "memoryMode"]),
    ("lib/ai/system.ts", ["buildSystemPrompt", "KNOWN USER MEMORIES"]),
    ("prisma/schema.prisma", ["model Memory", "preferredLanguage", '@@map("memories")']),
    ("db/schema.sql", ["memories", "row level security", "180 days"]),
]
ok = fail = 0
for rel, needles in CHECKS:
    p = os.path.join(ROOT, rel)
    if not os.path.exists(p):
        print(f"FAIL missing {rel}"); fail += 1; continue
    src = open(p, encoding="utf-8", errors="ignore").read()
    miss = [n for n in needles if n not in src]
    if miss:
        print(f"FAIL {rel} missing {miss}"); fail += 1
    else:
        print(f"ok {rel}"); ok += 1
# No-claim guard: "unlimited" may appear only with false/no-guarantee context
bad = []
for rel, _ in CHECKS:
    src = open(os.path.join(ROOT, rel), encoding="utf-8", errors="ignore").read().lower()
    if "unlimited" in src and ("unlimited: false" not in src and "koi wada nahi" not in src and "do not claim unlimited" not in src and "no unlimited" not in src and "no guaranteed" not in src):
        bad.append(rel)
if bad:
    print(f"FAIL unlimited-claim risk {bad}"); fail += 1
else:
    print("ok no unlimited memory claim"); ok += 1
print(f"\n{ok}/{ok+fail} phase4 checks pass")
sys.exit(0 if fail == 0 else 1)
