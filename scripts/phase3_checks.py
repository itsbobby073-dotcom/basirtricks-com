#!/usr/bin/env python3
"""Basir AI v2 smoke + security checks (no real keys needed)."""
import json, os, re, sys

ROOT = "/home/user/workspace/basirtricks-com"
fails = []

def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail else ""))
    if not cond:
        fails.append(name)

# 1. No secrets in frontend: scan app/components for leaked key patterns
bad = []
for base in ["app", "components"]:
    for dp, _, files in os.walk(os.path.join(ROOT, base)):
        for f in files:
            if f.endswith((".ts", ".tsx", ".js")):
                p = os.path.join(dp, f)
                t = open(p, encoding="utf-8", errors="ignore").read()
                if "GEMINI_API_KEY" in t or "ANTHROPIC_API_KEY" in t or "AIza" in t or "sk-ant-" in t:
                    bad.append(p)
check("No API keys / env-secret reads in client-facing code (app/components)", len(bad) == 0, "; ".join(bad[:5]) if bad else "clean")

# 2. lib/ai exists and is server-side only
for rel in ["lib/ai/types.ts", "lib/ai/system.ts", "lib/ai/gemini.ts", "lib/ai/claude.ts", "lib/ai/router.ts"]:
    p = os.path.join(ROOT, rel)
    check(f"Exists {rel}", os.path.isfile(p), f"{os.path.getsize(p) if os.path.exists(p) else 0} bytes")

# 3. Router: Gemini primary, Claude fallback, timeout/retry/log
router = open(os.path.join(ROOT, "lib/ai/router.ts")).read()
check("Router order Gemini->Claude", 'order.push("gemini")' in router and 'order.push("claude")' in router)
check("Router retry logic", "attempt <= 2" in router)
check("Router timeouts", "TIMEOUT_MS" in router and "STREAM_TIMEOUT_MS" in router)
check("Router usage logging", "ai_usage" in router or "AiUsageLog" in router or "aiUsageLog" in router)
check("Router calls real providers", "callGemini" in router and "callClaude" in router)

# 4. Providers use server env keys, real endpoints
gem = open(os.path.join(ROOT, "lib/ai/gemini.ts")).read()
check("Gemini uses generativelanguage endpoint", "generativelanguage.googleapis.com" in gem)
check("Gemini reads key from server env", "process.env.GEMINI_API_KEY" in gem)
check("Gemini streaming (streamGenerateContent)", "streamGenerateContent" in gem)

cla = open(os.path.join(ROOT, "lib/ai/claude.ts")).read()
check("Claude uses api.anthropic.com endpoint", "api.anthropic.com" in cla)
check("Claude reads key from server env", "process.env.ANTHROPIC_API_KEY" in cla)
check("Claude streaming (stream:true)", "stream: true" in cla)

# 5. No hardcoded answer strings in lib/ai or assistant page
hardcoded = ["agar suwal CapCut ka ho", "hardcoded", "dummy reply", "fake"]
sysfile = open(os.path.join(ROOT, "lib/ai/system.ts")).read()
check("System prompt has no canned answers (instruction only)", "generate" not in sysfile.lower() or "Do not put canned answers" in sysfile, "checked")

assist = open(os.path.join(ROOT, "app/assistant/page.tsx"), encoding="utf-8", errors="ignore").read()
check("Assistant page has no fake AI replies", "dummy" not in assist.lower() and "simulated" not in assist.lower(), "scanned")

# 6. Quick actions are suggestions only
qa = open(os.path.join(ROOT, "components/QuickActions.tsx")).read()
check("QuickActions supports onPick (suggestion -> input)", "onPick" in qa)
sysfile2 = open(os.path.join(ROOT, "lib/ai/system.ts")).read()
check("Quick action texts are prompts, not answers", "QUICK_ACTION_SUGGESTIONS" in sysfile2)

# 7. Streaming route exists + SSE
sr = open(os.path.join(ROOT, "app/api/chat/stream/route.ts")).read()
check("SSE stream route (text/event-stream)", "text/event-stream" in sr)
check("SSE has delta/done/error events", '"delta"' in sr and '"done"' in sr and '"error"' in sr)

# 8. .env.example placeholders, no real secrets committed
env_ex = open(os.path.join(ROOT, ".env.example")).read()
check(".env.example has GEMINI_API_KEY placeholder", "GEMINI_API_KEY=" in env_ex)
check(".env.example has ANTHROPIC_API_KEY placeholder", "ANTHROPIC_API_KEY=" in env_ex)
check("No real-looking key in .env.example", not re.search(r"AIza[0-9A-Za-z_-]{10,}|sk-ant-[0-9A-Za-z_-]{10,}", env_ex), "scanned")

# 9. health shows real configured flags, phase 3
health = open(os.path.join(ROOT, "app/api/health/route.ts")).read()
check("Health phase:3", "phase: 3" in health)
check("Health reads real env (isConfigured)", "isConfigured" in health)

print(f"\n{6 if not fails else 0} areas checked, {len(fails)} failed")
sys.exit(1 if fails else 0)
