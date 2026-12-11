import { NextResponse } from 'next/server'
import { supabaseConfigured } from '@/lib/supabase/client'
import { CATEGORIES } from '@/lib/tools'
// Admin scaffold (Phase 5): DB-ready validation. Real insert sirf Supabase configured hone par
// (Phase 6 ke saath), warna honest 503 — kabhi fake "saved" nahi.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const category = typeof body.category === 'string' ? body.category.trim() : ''
  if (!name) return NextResponse.json({ ok: false, message: 'Tool name required hai.' }, { status: 400 })
  if (!CATEGORIES.includes(category)) return NextResponse.json({ ok: false, message: `Category in mein se ho: ${CATEGORIES.join(', ')}` }, { status: 400 })
  if (!supabaseConfigured) return NextResponse.json({ ok: false, scaffold: true, message: 'Scaffold mode: Supabase connect nahi hai — kuch save nahi hua. NEXT_PUBLIC_SUPABASE_URL + ANON_KEY .env.local mein add karo.' }, { status: 503 })
  return NextResponse.json({ ok: false, scaffold: true, message: 'DB configured hai, lekin real insert abhi aana baqi hai — user data delete/reset nahi hua.' }, { status: 501 })
}
export async function GET() {
  return NextResponse.json({ kind: 'tools', scaffold: true, dbConnected: supabaseConfigured, categories: CATEGORIES, note: 'Tools list data/tools.json se aa rahi hai; DB connect hone par yahan se live aayegi.' })
}
