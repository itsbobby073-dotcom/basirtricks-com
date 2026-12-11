'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import { listDeviceMemories, addDeviceMemory, updateDeviceMemory, deleteDeviceMemory, clearDeviceMemories, pruneDeviceExpired, getLanguagePref, setLanguagePref } from '@/lib/memory/storage-client'
import type { MemoryRow } from '@/lib/memory/service'

type Mode = 'device' | 'db' | undefined

const TYPES = ['preference', 'project', 'learning', 'personal', 'other'] as const
const LANGS = [
  { v: 'roman_urdu', label: 'Roman Urdu' },
  { v: 'urdu', label: 'Urdu' },
  { v: 'english', label: 'English' },
]

function cookieOrLocalUserId(): string {
  try {
    const local = localStorage.getItem('basir_user_id') || ''
    if (local) return local
    const m = document.cookie.match(/(?:^|;\s*)basir_user_id=([^;]+)/)
    if (m) return decodeURIComponent(m[1])
  } catch {}
  return ''
}

export default function MemoryPage() {
  const [items, setItems] = useState<MemoryRow[]>([])
  const [mode, setMode] = useState<Mode>(undefined)
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [type, setType] = useState<string>('other')
  const [imp, setImp] = useState(1)
  const [editId, setEditId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [msg, setMsg] = useState('')
  const [lang, setLang] = useState('roman_urdu')
  const [retention, setRetention] = useState<{ ttl: number; max: number } | null>(null)

  function refreshDevice() {
    const pruned = pruneDeviceExpired()
    const list = listDeviceMemories()
    setItems(list)
    if (pruned > 0) setMsg(`${pruned} expired (unpinned, 180 din+) memory auto-clean ho gayi.`)
  }

  useEffect(() => {
    setLang(getLanguagePref())
    const uid = cookieOrLocalUserId()
    if (!uid) {
      setMode('device')
      setDbConfigured(false)
      refreshDevice()
      setLoading(false)
      return
    }
    // DB available? Try API; API tells us mode.
    fetch(`/api/memories?userId=${encodeURIComponent(uid)}`)
      .then((r) => r.json())
      .then((j: any) => {
        setDbConfigured(Boolean(j.dbConfigured))
        if (j.mode === 'db' && Array.isArray(j.memories)) {
          setMode('db')
          setItems(j.memories)
          if (j.retention) setRetention({ ttl: j.retention.ttlDays, max: j.retention.maxPerUser })
        } else {
          setMode('device')
          refreshDevice()
        }
        setLoading(false)
      })
      .catch(() => {
        setMode('device')
        setDbConfigured(false)
        refreshDevice()
        setLoading(false)
      })
  }, [])

  function pickLang(v: string) {
    setLang(v)
    setLanguagePref(v)
    const uid = cookieOrLocalUserId()
    if (mode === 'db' && uid) {
      fetch('/api/preferences', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, preferredLanguage: v }) })
        .then((r) => r.json())
        .then((j: any) => setMsg(j.ok ? `Language pref saved: ${v} (DB)` : `Language pref device mein saved (${j.error || 'DB error'})`))
        .catch(() => setMsg(`Language pref device mein saved: ${v}`))
    } else {
      setMsg(`Language pref saved: ${v} (device)`)
    }
  }

  async function add() {
    setMsg('')
    const clean = text.trim()
    if (!clean) return
    if (mode === 'db') {
      const uid = cookieOrLocalUserId()
      if (!uid) { setMsg('User id nahi mila — login karo ya device mode use karo.'); return }
      const r = await fetch('/api/memories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, text: clean, type, importance: imp }) })
      const j = await r.json().catch(() => null)
      if (j?.ok && j.memory) {
        setItems((p) => [j.memory, ...p])
        setText('')
        setMsg('Memory save ho gayi (DB).')
      } else {
        setMsg(j?.error || `Error ${r.status}`)
      }
    } else {
      const res = addDeviceMemory({ type, text: clean, importance: imp })
      if ('error' in res) setMsg(res.error)
      else {
        refreshDevice()
        setText('')
        setMsg('Memory save ho gayi (is device par).')
      }
    }
  }

  async function applyEdit() {
    if (!editId) return
    const clean = editText.trim()
    if (!clean) return
    if (mode === 'db') {
      const uid = cookieOrLocalUserId()
      const r = await fetch('/api/memories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, id: editId, text: clean }) })
      const j = await r.json().catch(() => null)
      if (j?.ok && j.memory) {
        setItems((p) => p.map((m) => (m.id === editId ? j.memory : m)))
        setEditId(null)
        setMsg('Memory update ho gayi.')
      } else setMsg(j?.error || `Error ${r.status}`)
    } else {
      const res = updateDeviceMemory(editId, { text: clean })
      if ('error' in res) setMsg(res.error)
      else { refreshDevice(); setEditId(null); setMsg('Memory update ho gayi.') }
    }
  }

  async function togglePin(m: MemoryRow) {
    if (mode === 'db') {
      const uid = cookieOrLocalUserId()
      const r = await fetch('/api/memories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, id: m.id, pinned: !m.pinned }) })
      const j = await r.json().catch(() => null)
      if (j?.ok && j.memory) setItems((p) => p.map((x) => (x.id === m.id ? j.memory : x)))
      else setMsg(j?.error || `Error ${r.status}`)
    } else {
      updateDeviceMemory(m.id, { pinned: !m.pinned })
      refreshDevice()
    }
  }

  async function cycleImportance(m: MemoryRow) {
    const next = (m.importance % 5) + 1
    if (mode === 'db') {
      const uid = cookieOrLocalUserId()
      const r = await fetch('/api/memories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, id: m.id, importance: next }) })
      const j = await r.json().catch(() => null)
      if (j?.ok && j.memory) setItems((p) => p.map((x) => (x.id === m.id ? j.memory : x)))
      else setMsg(j?.error || `Error ${r.status}`)
    } else {
      updateDeviceMemory(m.id, { importance: next })
      refreshDevice()
    }
  }

  async function remove(id: string) {
    if (mode === 'db') {
      const uid = cookieOrLocalUserId()
      const r = await fetch('/api/memories', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, id }) })
      const j = await r.json().catch(() => null)
      if (j?.ok) { setItems((p) => p.filter((m) => m.id !== id)); setMsg('Memory delete ho gayi.') }
      else setMsg(j?.error || `Error ${r.status}`)
    } else {
      deleteDeviceMemory(id)
      refreshDevice()
      setMsg('Memory delete ho gayi.')
    }
  }

  async function clearAll() {
    if (mode === 'db') {
      const uid = cookieOrLocalUserId()
      const r = await fetch('/api/memories', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid, clearAll: true }) })
      const j = await r.json().catch(() => null)
      if (j?.ok) { setItems([]); setMsg(`${j.deleted || 0} memories delete ho gayi.`) }
      else setMsg(j?.error || `Error ${r.status}`)
    } else {
      clearDeviceMemories()
      refreshDevice()
      setMsg('Saari memories delete ho gayi (is device).')
    }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ mode: mode || 'device', exportedAt: new Date().toISOString(), memories: items }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'basirtricks-memories.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const ttl = retention?.ttl ?? 180
  const max = retention?.max ?? 100

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-8 pb-24">
        <p className="text-sm text-fuchsia-300">🧠 Long-term memory — Phase 4</p>
        <h1 className="mt-1 text-3xl font-black">Meri Memories</h1>
        <p className="mt-2 text-sm leading-6 text-white/65">
          Jo yahan save hoga, Basir AI usay relevant sawal par context mein use karega.
          Limit: <b className="text-white">{max} memories</b> · unpinned <b className="text-white">{ttl} din</b> ke baad auto-clean.
          Pinned kabhi auto-delete nahi hoti. <span className="text-amber-300">Unlimited / lifetime memory ka koi wada nahi</span> — ye clear retention policy hai.
        </p>

        <div className="glass mt-4 rounded-2xl p-3 text-xs leading-5 text-white/60">
          {loading ? 'Loading…' : mode === 'db' ? 'Mode: Database (persistent, account se linked — Supabase/Prisma).' : 'Mode: Device (is browser mein localStorage). Database connect hote hi yehi page account memory dikhayega.'}
          {dbConfigured === null && !loading ? '' : ''}
        </div>

        <div className="glass mt-4 rounded-3xl p-5">
          <h2 className="text-sm font-bold">Jawab ki bhasha (preference)</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <button key={l.v} onClick={() => pickLang(l.v)} className={lang === l.v ? 'rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-4 py-2 text-xs font-bold text-white' : 'glass rounded-full px-4 py-2 text-xs font-bold text-white/70'}>{l.label}</button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-white/45">Assistant page par bhi bhasha badal sakte ho — dono jagah same pref use hoti hai.</p>
        </div>

        <div className="glass mt-4 rounded-3xl p-5">
          <h2 className="text-sm font-bold">Nayi memory save karo</h2>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} placeholder="Jaise: 'Mera project BasirTricks.com hai' ya 'Mujhe CapCut pasand hai'…" className="glass mt-3 w-full rounded-2xl p-3 text-sm outline-none placeholder:text-white/35" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select value={type} onChange={(e) => setType(e.target.value)} className="glass rounded-full px-3 py-2 text-xs">
              {TYPES.map((t) => <option key={t} value={t} className="bg-ink">{t}</option>)}
            </select>
            <select value={imp} onChange={(e) => setImp(Number(e.target.value))} className="glass rounded-full px-3 py-2 text-xs">
              {[1,2,3,4,5].map((n) => <option key={n} value={n} className="bg-ink">importance {n}</option>)}
            </select>
            <button onClick={add} className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-5 py-2 text-xs font-bold text-white">Save memory</button>
            <span className="text-[11px] text-white/45">{text.length}/500</span>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-amber-200/70">Sensitive cheez (password, API key, card, CNIC, phone) save karne se block ho jayegi — security ke liye.</p>
          {msg && <p className="mt-2 text-xs leading-5 text-fuchsia-200">{msg}</p>}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <h2 className="font-bold">Saved memories ({items.length}/{max})</h2>
          <div className="flex gap-2">
            <button onClick={exportJson} className="glass rounded-full px-3 py-1.5 text-xs font-bold">Export JSON</button>
            {items.length > 0 && <button onClick={clearAll} className="glass rounded-full px-3 py-1.5 text-xs font-bold text-red-300">Sab delete</button>}
          </div>
        </div>

        {loading ? <p className="mt-4 text-sm text-white/50">Memories load ho rahi hain…</p> : items.length === 0 ? (
          <div className="glass mt-4 rounded-3xl p-6 text-center">
            <p className="text-sm text-white/60">Abhi koi memory nahi hai.</p>
            <p className="mt-1 text-xs text-white/45">Upar pehli memory save karo — jaise apna project ya pasand.</p>
            <Link href="/assistant" className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-5 py-2 text-xs font-bold text-white">Basir AI se baat karo</Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {items.map((m) => (
              <li key={m.id} className="glass rounded-2xl p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-violet2/30 px-2 py-0.5 font-bold text-fuchsia-200">{m.type}</span>
                  <button onClick={() => cycleImportance(m)} title="Importance 1-5 (tap to change)" className="rounded-full bg-white/10 px-2 py-0.5 font-bold text-white/75">★ {m.importance}</button>
                  {m.pinned && <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-bold text-amber-200">📌 pinned</span>}
                  <span className="text-white/40">{new Date(m.updatedAt).toLocaleDateString()}</span>
                </div>
                {editId === m.id ? (
                  <div className="mt-2">
                    <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={3} maxLength={500} className="glass w-full rounded-2xl p-3 text-sm outline-none" />
                    <div className="mt-2 flex gap-2">
                      <button onClick={applyEdit} className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-4 py-1.5 text-xs font-bold text-white">Save</button>
                      <button onClick={() => setEditId(null)} className="glass rounded-full px-4 py-1.5 text-xs font-bold">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm leading-6 text-white/90">{m.text}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                  <button onClick={() => { setEditId(m.id); setEditText(m.text) }} className="text-fuchsia-300 hover:underline">Edit</button>
                  <button onClick={() => togglePin(m)} className="text-white/70 hover:underline">{m.pinned ? 'Unpin' : 'Pin'}</button>
                  <button onClick={() => remove(m.id)} className="text-red-300 hover:underline">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 text-center text-[11px] leading-5 text-white/40">
          Cabinet: user khud review/edit/delete kar sakta hai. DB mode mein memory server par (account-linked) rehti hai; device mode mein sirf is browser mein.
          AI har relevant jawab mein zyada se zyada {max} total mein se sirf 5 memories aur 1200 characters tak context use karegi — baaki kaam mein nahi ayengi.
        </p>
      </main>
    </div>
  )
}
