import { NextResponse } from 'next/server'
import { isConfigured } from '@/lib/ai/types'
// Admin scaffold (Phase 5): AI provider health + usage view.
// API keys ke values kabhi expose nahi; sirf true/false presence + counts (DB hone par).
export async function GET() {
  const c = isConfigured()
  return NextResponse.json({
    ok: true, scaffold: true,
    dbConnected: Boolean(process.env.DATABASE_URL),
    providers: {
      gemini: { keySet: c.gemini, role: 'primary (Gemini → Claude fallback)' },
      claude: { keySet: c.claude, role: 'fallback' },
    },
    usage: { totalLogs: 0, note: 'Scaffold: AI usage logs DB connect hone par yahan live counts dikhenge. Total count ka koi fake number nahi.' },
    errors: { note: 'Error monitor: DB connect hone par yahan recent errors dikhenge.' },
  })
}
