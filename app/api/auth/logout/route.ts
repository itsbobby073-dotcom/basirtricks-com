import { NextResponse } from 'next/server'

export async function POST() {
  const res = NextResponse.json({ ok: true, signedOut: true, note: 'Phase 1 scaffold: Supabase signOut yahan hoga jab DB connect ho.' }, { status: 200 })
  return res
}
