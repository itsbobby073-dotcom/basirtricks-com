'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Orb from '@/components/Orb'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('')
    try {
      const supabase = createClient()
      if (!supabase) { setMsg('Supabase abhi configured nahi — scaffold ready hai.'); return }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg(error.message)
      else router.push('/dashboard')
    } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Orb size={56} />
      <h1 className="mt-4 text-3xl font-black">Login</h1>
      <form onSubmit={submit} className="glass mt-6 space-y-3 rounded-3xl p-5">
        <input value={email} onChange={e => setEmail(e.target.value)} type="email" required placeholder="Email" className="w-full rounded-full bg-white/5 px-5 py-3 text-sm outline-none" />
        <input value={password} onChange={e => setPassword(e.target.value)} type="password" required placeholder="Password" className="w-full rounded-full bg-white/5 px-5 py-3 text-sm outline-none" />
        <button disabled={busy} className="w-full rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 py-3 font-bold disabled:opacity-50">{busy ? '...' : 'Login'}</button>
        {msg && <p className="text-center text-xs text-white/80">{msg}</p>}
      </form>
      <p className="mt-4 text-center text-xs text-white/60">Account nahi? <Link className="text-lilac" href="/signup">Sign up</Link></p>
    </div>
  )
}
