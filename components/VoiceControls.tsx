'use client'
import { useEffect, useRef, useState } from 'react'
import { speechSupported, recognitionSupported, langCode, getVoices, speak, silence, isSpeaking, startListening, type VoiceInfo } from '@/lib/voice/speech'

const ERR_MSG: Record<string, string> = {
  'not-allowed': 'Mic permission nahi mili — browser address bar mein mic allow karo.',
  'service-not-allowed': 'Mic permission nahi mili — browser address bar mein mic allow karo.',
  'no-speech': 'Kuch suna nahi — mic ke qareeb bol kar dobara try karo.',
  'network': 'Voice recognition network chahiye — Wi-Fi/data check karo.',
  'audio-capture': 'Mic nahi mila — device check karo.',
  'start-failed': 'Mic start nahi hua — dobara tap karo.',
  default: 'Voice input error — dobara try karo.',
}

export default function VoiceControls({ onTranscript, lang, lastAiText }: { onTranscript: (t: string) => void; lang: string; lastAiText?: string }) {
  const [voices, setVoices] = useState<VoiceInfo[]>([])
  const [voiceURI, setVoiceURI] = useState('')
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState('')
  const [live, setLive] = useState('')
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const load = () => setVoices(getVoices())
    load()
    if (speechSupported()) window.speechSynthesis.onvoiceschanged = load
    return () => { stopRef.current?.(); silence() }
  }, [])

  function toggleMic() {
    if (listening) { stopRef.current?.(); setListening(false); return }
    setError(''); setLive('')
    if (!recognitionSupported()) { setError('Is browser mein voice input support nahi (Chrome/Android par chalega). Typing use karo.'); return }
    const stop = startListening({
      lang: langCode(lang),
      onResult: (finalText, interim) => { setLive(interim); if (finalText) onTranscript(finalText) },
      onError: (code) => { setError(ERR_MSG[code] || ERR_MSG.default); setListening(false) },
      onEnd: () => setListening(false),
    })
    if (!stop) { setError('Is browser mein voice input support nahi (Chrome/Android par chalega). Typing use karo.'); return }
    stopRef.current = stop
    setListening(true)
  }

  function playLast() {
    if (!lastAiText) return
    if (!speechSupported()) { setError('Is browser mein voice output support nahi.'); return }
    if (isSpeaking()) { silence(); setSpeaking(false); return }
    setError('')
    speak(lastAiText, { lang: langCode(lang), voiceURI: voiceURI || undefined })
    setSpeaking(true)
    setTimeout(() => setSpeaking(isSpeaking()), 600)
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={toggleMic} title={recognitionSupported() ? 'Bol kar likho (browser voice)' : 'Voice input support nahi'} className={listening ? 'rounded-full bg-gradient-to-r from-red-500 to-fuchsia-500 px-4 py-3 text-sm font-bold text-white' : 'glass rounded-full px-4 py-3 text-sm'}>
          {listening ? '■ Rok' : '🎤'}
        </button>
        <button type="button" onClick={playLast} disabled={!lastAiText} title="Aakhri jawab sunen (browser voice)" className="glass rounded-full px-4 py-3 text-sm disabled:opacity-40">
          {speaking ? '⏹' : '🔊'}
        </button>
        {voices.length > 0 && (
          <select value={voiceURI} onChange={(e) => setVoiceURI(e.target.value)} title="Voice select" className="max-w-32 rounded-full border border-white/15 bg-white/10 px-2 py-3 text-xs outline-none">
            <option value="">Auto voice</option>
            {voices.slice(0, 30).map((v) => (<option key={v.uri || v.name} value={v.uri || ''}>{v.name.slice(0, 28)} ({v.lang})</option>))}
          </select>
        )}
      </div>
      {live && <p className="text-[11px] text-white/50">Suna: {live}…</p>}
      {error && <p className="max-w-48 text-[11px] text-amber-200">{error}</p>}
      <p className="max-w-48 text-[10px] leading-4 text-white/40">Voice browser-only hai (Web Speech API) — server STT nahi hai, mic ke liye internet chahiye ho sakta hai.</p>
    </div>
  )
}
