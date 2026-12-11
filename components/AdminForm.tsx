'use client'
import { useState } from 'react'
export default function AdminForm({ endpoint, fields, buttonLabel }: { endpoint: string; fields: { name: string; label: string; type?: string; placeholder?: string; required?: boolean }[]; buttonLabel: string }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg('')
    const data = Object.fromEntries(new FormData(e.currentTarget).entries())
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const j = await res.json().catch(() => ({}))
      setMsg(j.message || (res.ok ? 'Done.' : `Error ${res.status}: scaffold mode — DB se connected nahi, kuch save nahi hua.`))
    } catch { setMsg('Network error — kuch save wala response nahi mila. Dobara try karo.') }
    setBusy(false)
  }
  return (
    <form onSubmit={submit} className="glass space-y-3 rounded-3xl p-5">
      {fields.map(f => (
        <label key={f.name} className="block">
          <span className="mb-1 block text-xs font-bold uppercase tracking-widest text-lilac">{f.label}</span>
          <input name={f.name} type={f.type || 'text'} placeholder={f.placeholder} required={f.required} className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-fuchsia-400/60" />
        </label>
      ))}
      <button disabled={busy} className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-6 py-3 text-sm font-bold disabled:opacity-50">{busy ? 'Saving…' : buttonLabel}</button>
      {msg && <p className="text-sm text-amber-200">{msg}</p>}
    </form>
  )
}
