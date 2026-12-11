import { NextResponse } from 'next/server'
import { supabaseConfigured } from '@/lib/supabase/client'
// Admin scaffold (Phase 5): announcements create. DB-ready validation, honest no-save without DB.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (!title) return NextResponse.json({ ok: false, message: 'Announcement title required hai.' }, { status: 400 })
  if (!supabaseConfigured) return NextResponse.json({ ok: false, scaffold: true, message: 'Scaffold mode: Supabase connect nahi hai — kuch save nahi hua.' }, { status: 503 })
  return NextResponse.json({ ok: false, scaffold: true, message: 'DB configured hai, lekin real insert abhi aana baqi hai.' }, { status: 501 })
}
export async function GET() {
  return NextResponse.json({ kind: 'announcements', scaffold: true, dbConnected: supabaseConfigured, note: 'DB connect hone par announcements yahan se live aayengi.' })
}
