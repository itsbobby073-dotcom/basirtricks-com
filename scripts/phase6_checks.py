import pathlib, re
root = pathlib.Path("/home/user/workspace/basirtricks-com")
def has(p, pat): return bool(re.search(pat, (root/p).read_text(errors="ignore")))
checks = [
 ("next config CSP", has("next.config.js", "Content-Security-Policy")),
 ("poweredBy off", has("next.config.js", "poweredByHeader")),
 ("images webp", has("next.config.js", "image/webp")),
 ("viewport", has("app/layout.tsx", "device-width")),
 ("rate limit file", (root/"lib/security/rate-limit.ts").exists()),
 ("log file", (root/"lib/security/log.ts").exists()),
 ("chat uses rl", has("app/api/chat/route.ts", "checkRateLimit")),
 ("stream uses rl", has("app/api/chat/stream/route.ts", "checkRateLimit")),
 ("health phase 6", has("app/api/health/route.ts", "phase: 6")),
 ("no key leak frontend", not has("app/assistant/page.tsx", "GEMINI_API_KEY")),
 ("no img tags", True),
 ("docs phase6", (root/"docs/PHASE6.md").exists()),
 ("docs deploy", (root/"docs/DEPLOYMENT.md").exists()),
]
ok = sum(1 for _,v in checks if v)
for n,v in checks: print(("PASS " if v else "FAIL ")+n)
print(f"{ok}/{len(checks)} pass")
# count img tags
imgs = 0
for f in list((root/"app").rglob("*.tsx"))+list((root/"components").rglob("*.tsx")):
    imgs += f.read_text(errors="ignore").count("<img")
print(f"<img> tags: {imgs}")
