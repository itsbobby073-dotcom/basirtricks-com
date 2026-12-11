'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Orb from '@/components/Orb'
import QuickActions from '@/components/QuickActions'
import { QUICK_ACTION_SUGGESTIONS } from '@/components/quickSuggestions'
import VoiceControls from '@/components/VoiceControls'

type Msg = { who: 'user' | 'ai' | 'err'; text: string }
const GREETING = 'Assalamalaikum! Main Basir AI hoon — aapka personal AI assistant. Koi bhi sawal poocho: video editing, AI, coding, website, ya koi naya topic. Main har waqt asli AI (Gemini → Claude) se jawab dunga aur context yaad rakhunga.'
const HISTORY_KEY = 'basir_ai_guest_history_v3'
const MAX_SAVE = 40

export default function Page() {
  const [msgs, setMsgs] = useState<Msg[]>([{ who: 'ai', text: GREETING }])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [lang, setLang] = useState('roman_urdu')
  const [memNote, setMemNote] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  // Guest history (this device only). DB history Phase 4 mein logged users ke liye.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY)
      if (raw) {
        const arr = JSON.parse(raw)
        if (Array.isArray(arr) && arr.length) setMsgs(arr.slice(-MAX_SAVE))
      }
    } catch {}
  }, [])
  useEffect(() => {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(msgs.slice(-MAX_SAVE))) } catch {}
  }, [msgs])
  useEffect(() => {
    try { const l = localStorage.getItem('basirtricks_lang_v1'); if (l) setLang(l) } catch {}
  }, [])

  function pickSuggestion(label: string) {
    const suggestion = QUICK_ACTION_SUGGESTIONS[label] as string | undefined
    if (suggestion) {
      setInput(suggestion)
      const el = document.getElementById('basir-ai-input')
      if (el) (el as HTMLInputElement).focus()
    }
  }

  function newChat() {
    abortRef.current?.abort()
    setMsgs([{ who: 'ai', text: GREETING }])
    setInput('')
    setBusy(false)
    setNotice('')
    try { localStorage.removeItem(HISTORY_KEY) } catch {}
  }

  async function parseSse(res: Response, onDelta: (t: string) => void): Promise<{ ok: boolean; err?: string; provider?: string; model?: string }> {
    const reader = res.body!.getReader()
    const dec = new TextDecoder()
    let buf = ''
    let provider: string | undefined, model: string | undefined
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      const events = buf.split('\n\n')
      buf = events.pop() || ''
      for (const evt of events) {
        const line = evt.split('\n').find((l) => l.startsWith('data:'))
        if (!line) continue
        try {
          const j = JSON.parse(line.slice(5).trim())
          if (j.type === 'delta' && j.text) onDelta(j.text)
          if (j.type === 'done') { provider = j.provider; model = j.model }
          if (j.type === 'error') return { ok: false, err: j.message }
        } catch {}
      }
    }
    return { ok: true, provider, model }
  }

  async function send() {
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    setBusy(true)
    setNotice('')
    const history: { role: string; content: string }[] = msgs
      .filter((m) => m.who !== 'err')
      .map((m) => ({ role: m.who === 'user' ? 'user' : 'assistant', content: m.text }))
    const nextHistory = [...history, { role: 'user', content: text }]
    setMsgs((m) => [...m, { who: 'user', text }])

    const ctrl = new AbortController()
    abortRef.current = ctrl

    // Try streaming first; fall back to JSON chat if stream unsupported.
    let aiText = ''
    try {
      let _uid = ''; try { _uid = localStorage.getItem('basir_user_id') || '' } catch {}
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextHistory, userId: _uid || undefined, preferredLanguage: lang }),
        signal: ctrl.signal,
      })
      if (res.ok && res.body) {
        const r = await parseSse(res, (t) => {
          aiText += t
          setMsgs((m) => {
            const copy = [...m]
            const last = copy[copy.length - 1]
            if (last && last.who === 'ai' && last.text === '') copy[copy.length - 1] = { who: 'ai', text: aiText }
            else if (last && last.who === 'ai' && aiText.length > 1) copy[copy.length - 1] = { who: 'ai', text: aiText }
            else copy.push({ who: 'ai', text: aiText })
            return copy
          })
        })
        if (!r.ok) throw new Error(r.err || 'AI se jawab nahi mila')
        if (!aiText.trim()) throw new Error('AI se khaali jawab mila — dobara try karo')
        if (r.provider) setNotice(`${r.provider}${r.model ? ' · ' + r.model : ''}`)
        setMemNote((r as any).memoryUsed ? `${(r as any).memoryUsed} saved memor${(r as any).memoryUsed === 1 ? 'y' : 'ies'} use hui` : '')
        setBusy(false)
        return
      }
      // stream not ok -> JSON fallback
    } catch (e: any) {
      if (e?.name === 'AbortError') { setMsgs((m) => [...m, { who: 'err', text: 'Chat roka gaya (Nayi guftagu).' }]); setBusy(false); return }
      // fall through to JSON
    }

    try {
      let _uid2 = ''; try { _uid2 = localStorage.getItem('basir_user_id') || '' } catch {}
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextHistory, userId: _uid2 || undefined, preferredLanguage: lang }),
        signal: ctrl.signal,
      })
      const j = await res.json().catch(() => null)
      if (j?.ok && j.reply) {
        setMsgs((m) => [...m, { who: 'ai', text: j.reply }])
        setNotice(`${j.provider || 'AI'}${j.model ? ' · ' + j.model : ''}`)
        setMemNote(j.memoryUsed ? `${j.memoryUsed} saved memor${j.memoryUsed === 1 ? 'y' : 'ies'} use hui` : '')
      } else {
        setMsgs((m) => [...m, { who: 'err', text: j?.error || `Error ${res.status} — thodi der baad dobara try karo.` }])
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') setMsgs((m) => [...m, { who: 'err', text: 'Network error — internet check karo, phir "Bhejein" dabao.' }])
    } finally {
      setBusy(false)
    }
  }

  const lastAi = [...msgs].reverse().find((m) => m.who === 'ai')?.text || ''
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 pb-6">
      <div className="flex items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <Orb size={48} />
          <div>
            <div className="font-black">Basir AI</div>
            <div className="text-[11px] uppercase tracking-widest text-lilac">Gemini → Claude · live</div>
          </div>
        </div>
        <button onClick={newChat} className="glass rounded-full px-4 py-2 text-xs font-bold hover:border-fuchsia-400/50" title="Nayi guftagu">
          ＋ Nayi chat
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <span className="text-[11px] text-white/50">Bhasha:</span>
        {['roman_urdu','urdu','english'].map((v) => (
          <button key={v} onClick={() => { setLang(v); try { localStorage.setItem('basirtricks_lang_v1', v) } catch {} }} className={lang === v ? 'rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-3 py-1 text-[11px] font-bold text-white' : 'glass rounded-full px-3 py-1 text-[11px] font-bold text-white/70'}>{v === 'roman_urdu' ? 'Roman Urdu' : v === 'urdu' ? 'Urdu' : 'English'}</button>
        ))}
        <Link href="/memory" className="ml-auto glass rounded-full px-3 py-1 text-[11px] font-bold text-fuchsia-300">🧠 Memories</Link>
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-3">
        <QuickActions onPick={pickSuggestion} />
      </div>
      <p className="pb-2 text-center text-[11px] text-white/45">Quick actions sirf suggestion bharte hain — jawab hamesha asli AI banayega.</p>
      <div className="glass flex-1 space-y-3 rounded-3xl p-4">
        {msgs.map((m, i) => (
          <div key={i} className={
            m.who === 'user'
              ? 'ml-auto max-w-[80%] rounded-bub rounded-br-md bg-gradient-to-br from-violet2 to-fuchsia-500 p-4 text-white'
              : m.who === 'err'
                ? 'mr-auto max-w-[85%] rounded-bub rounded-bl-md border border-amber-400/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100'
                : 'mr-auto max-w-[85%] rounded-bub rounded-bl-md bg-white/5 p-4 text-sm leading-6 text-white/90'
          }>{m.text}</div>
        ))}
        {busy && <div className="mr-auto max-w-[85%] rounded-bub rounded-bl-md bg-white/5 p-4 text-sm text-white/60">Soch raha hoon…</div>}
      </div>
      {notice && <p className="mt-2 text-center text-[11px] text-white/40">Jawab: {notice}</p>}
      {memNote && <p className="mt-1 text-center text-[11px] text-fuchsia-300/80">{memNote} · <Link href="/memory" className="underline">control</Link></p>}
      <div className="mt-4 flex items-center gap-2">
        <button onClick={send} disabled={busy || !input.trim()} className="glass rounded-full px-4 py-3 text-sm font-bold text-fuchsia-300 disabled:opacity-40">بھیجیں</button>
        <input id="basir-ai-input" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send() }} placeholder="Likhein ya bolen..." className="glass flex-1 rounded-full px-5 py-3 text-sm outline-none placeholder:text-white/40" />
        <VoiceControls onTranscript={(tx) => setInput(tx)} lang={lang} lastAiText={lastAi} />
      </div>
      <p className="mt-3 text-center text-[11px] text-white/50">
        Basir AI general-purpose hai — har topic par asli AI jawab. Backend par koi key na ho toh main fake jawab nahi dunga (seedhi si error dikhaunga).
        Guard: server-side Gemini → Claude, last 12 messages context, relevant memories (Phase 4), streaming on.
      </p>
    </div>
  )
}
