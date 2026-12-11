// Phase 5 — Web Speech API helpers (browser-only).
// Honest scope: SpeechRecognition + SpeechSynthesis browser mein hain.
// Server-side STT/TTS (Whisper/ElevenLabs) abhi nahi hai — yahan fake server claim nahi.
// Types: Web Speech API TS lib mein nahi hota, is liye any cast safe hai.

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}
export function recognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
}
export function langCode(pref: string): string {
  if (pref === 'english') return 'en-US'
  return 'ur-PK' // roman_urdu + urdu dono ur-PK mic (browser Urdu/English mix samjhega)
}
export type VoiceInfo = { name: string; lang: string; uri?: string; local: boolean }
export function getVoices(): VoiceInfo[] {
  if (!speechSupported()) return []
  return window.speechSynthesis.getVoices().map((v: any) => ({ name: v.name, lang: v.lang, uri: v.voiceURI, local: v.localService }))
}
export function speak(text: string, opts?: { lang?: string; rate?: number; voiceURI?: string }): boolean {
  if (!speechSupported() || !text.trim()) return false
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text.slice(0, 4000))
  u.lang = opts?.lang || 'ur-PK'
  u.rate = opts?.rate || 1
  if (opts?.voiceURI) {
    const v = window.speechSynthesis.getVoices().find((x: any) => x.voiceURI === opts.voiceURI)
    if (v) u.voice = v
  }
  window.speechSynthesis.speak(u)
  return true
}
export function silence(): void {
  if (speechSupported()) window.speechSynthesis.cancel()
}
export function isSpeaking(): boolean {
  return speechSupported() && window.speechSynthesis.speaking
}
// Mic: returns stop function. onResult(finalText, interimText). onError(code).
export function startListening(opts: {
  lang: string
  onResult: (finalText: string, interim: string) => void
  onError?: (code: string) => void
  onEnd?: () => void
}): (() => void) | null {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  if (!Ctor) return null
  const rec = new Ctor()
  rec.lang = opts.lang
  rec.interimResults = true
  rec.continuous = false
  let finalText = ''
  rec.onresult = (e: any) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript
      else interim += r[0].transcript
    }
    opts.onResult(finalText, interim)
  }
  rec.onerror = (e: any) => opts.onError?.(String(e?.error || 'recognition-error'))
  rec.onend = () => opts.onEnd?.()
  try { rec.start() } catch { opts.onError?.('start-failed'); return null }
  return () => { try { rec.stop() } catch {} try { rec.abort() } catch {} }
}
