'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
type Monitor = { ok: boolean; dbConnected: boolean; providers: { gemini: { keySet: boolean }; claude: { keySet: boolean } }; usage: { totalLogs: number; note: string } }
export default function AiMonitor() {
  const [m, setM] = useState<Monitor | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { fetch('/api/admin/usage').then(r => r.json()).then(setM).catch(() => setErr('Usage API load nahi hua — thodi der baad refresh karo.')) }, [])
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24"><Header />
      <Link href="/admin" className="mt-6 inline-block text-sm text-lilac">← Admin</Link>
      <h1 className="mt-2 text-3xl font-black">Admin · AI Monitor</h1>
      <p className="mt-1 text-sm text-white/60">API health, provider status, usage aur error monitor — keys ke values kabhi nahi dikhenge, sirf set/not-set.</p>
      {err && <p className="glass mt-4 rounded-2xl p-4 text-sm text-amber-200">{err}</p>}
      {m && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="glass rounded-3xl p-5"><div className="text-xs font-bold uppercase tracking-widest text-lilac">Gemini (primary)</div><div className="mt-2 font-black">{m.providers.gemini.keySet ? 'Key set ✓ — live replies possible' : 'Key set nahi — honest 503 aayega'}</div></div>
          <div className="glass rounded-3xl p-5"><div className="text-xs font-bold uppercase tracking-widest text-lilac">Claude (fallback)</div><div className="mt-2 font-black">{m.providers.claude.keySet ? 'Key set ✓ — fallback ready' : 'Key set nahi — fallback off'}</div></div>
          <div className="glass rounded-3xl p-5"><div className="text-xs font-bold uppercase tracking-widest text-lilac">DB</div><div className="mt-2 font-black">{m.dbConnected ? 'Connected ✓' : 'Not connected — usage logs abhi nahi jama ho rahe'}</div></div>
          <div className="glass rounded-3xl p-5"><div className="text-xs font-bold uppercase tracking-widest text-lilac">Usage logs</div><div className="mt-2 font-black">{m.usage.totalLogs} (scaffold)</div><p className="mt-1 text-xs text-white/55">{m.usage.note}</p></div>
        </div>
      )}
    </div>
  )
}
