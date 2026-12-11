'use client'
import { useEffect, useState } from 'react'
import { progressKey } from '@/lib/courses'

export default function LessonProgress({ courseId, lessonIds }: { courseId: string; lessonIds: string[] }) {
  const [done, setDone] = useState<Record<string, boolean>>({})
  useEffect(() => {
    try { const raw = localStorage.getItem(progressKey(courseId)); if (raw) setDone(JSON.parse(raw)) } catch {}
  }, [courseId])
  const toggle = (id: string) => {
    const next = { ...done, [id]: !done[id] }
    setDone(next)
    try { localStorage.setItem(progressKey(courseId), JSON.stringify(next)) } catch {}
  }
  const doneCount = lessonIds.filter(id => done[id]).length
  const pct = lessonIds.length ? Math.round((doneCount / lessonIds.length) * 100) : 0
  return (
    <div>
      <div className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold">Your progress</span><span className="text-white/60">{doneCount}/{lessonIds.length} done · {pct}%</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-violet2 to-fuchsia-500 transition-all" style={{ width: pct + '%' }} /></div>
        <p className="mt-2 text-xs text-white/50">Progress is saved on this device only (guest mode). Real progress DB Phase 2b mein save hogi.</p>
      </div>
      <ol className="mt-4 space-y-3">
        {lessonIds.map((id, i) => (
          <li key={id} className="glass flex items-center gap-3 rounded-2xl p-4">
            <input type="checkbox" checked={!!done[id]} onChange={() => toggle(id)} aria-label={`Mark lesson ${i+1} done`} className="h-5 w-5 accent-fuchsia-500" />
            <span className={done[id] ? 'text-white/40 line-through' : ''}>Lesson {i+1}{done[id] ? ' ✓' : ''}</span>
            <span className="ml-auto text-xs text-white/50">{done[id] ? 'Completed' : 'Pending'}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
