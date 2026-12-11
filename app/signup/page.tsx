'use client'
import { useState } from 'react'
import Link from 'next/link'
import Orb from '@/components/Orb'
import { createClient } from '@/lib/supabase/client'

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)

export default function SignUpPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg('')
    try {
      const supabase = createClient()
      if (!supabase) { setMsg('Supabase abhi configured nahi — Phase 1 scaffold ready hai, Basir Supabase connect kare ga.'); return }
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name } } })
      if (error) setMsg(error.message)
      else setMsg('Account ban gaya — email confirm karo, phir login karo.')
    } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Orb size={56} />
      <h1 className="mt-4 text-3xl font-black">Sign Up</h1>
      <p className="mt-1 text-sm text-white/60">Free — Basir Tricks account.</p>
      <form onSubmit={submit} className="glass mt-6 space-y-3 rounded-3xl p-5">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" className="w-full rounded-full bg-white/5 px-5 py-3 text-sm outline-none" />
        <input value={email} onChange={e => setEmail(e.target.value)} type="email" required placeholder="Email" className="w-full rounded-full bg-white/5 px-5 py-3 text-sm outline-none" />
        <input value={password} onChange={e => setPassword(e.target.value)} type="password" required minLength={6} placeholder="Password (6+)" className="w-full rounded-full bg-white/5 px-5 py-3 text-sm outline-none" />
        <button disabled={busy || !configured} className="w-full rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 py-3 font-bold disabled:opacity-50">{busy ? '...' : 'Create account'}</button>
        {!configured && <p className="text-center text-[11px] text-white/50">Scaffold mode: Supabase connect hone par ye form live hoga.</p>}
        {msg && <p className="text-center text-xs text-white/80">{msg}</p>}
      </form>
      <p className="mt-4 text-center text-xs text-white/60">Already account hai? <Link className="text-lilac" href="/login">Login</Link></p>
    </div>
  )
}
