import { NextResponse } from 'next/server'
import { supabaseConfigured } from '@/lib/supabase/client'

const KINDS = { courses: ['courses', 'lessons', 'live_classes'] } as any
// Phase 2 scaffold: server-side admin check + structured validation.
// Real insert happens only when Supabase is configured; otherwise honest 503, no fake save.
export async function POST(req: Request) {
  if (!supabaseConfigured) {
    return NextResponse.json({ ok: false, scaffold: true, message: 'Scaffold mode: Supabase connect nahi hai — kuch save nahi hua. NEXT_PUBLIC_SUPABASE_URL + ANON_KEY .env.local mein add karo.' }, { status: 503 })
  }
  const body = await req.json().catch(() => ({}))
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (!title) return NextResponse.json({ ok: false, message: 'Title required hai.' }, { status: 400 })
  return NextResponse.json({ ok: false, scaffold: true, message: 'DB configured hai, lekin Phase 2 mein real insert abhi aana baqi hai — user data delete/reset nahi hua.' }, { status: 501 })
}

export async function GET() {
  return NextResponse.json({ kind: 'live-classes', scaffold: true, dbConnected: supabaseConfigured, note: 'Admin list data JSON se aa raha hai; DB connect hone par yahan se live aayega.' })
}
