import Header from '@/components/Header'
import AdminForm from '@/components/AdminForm'
import { allCourses, allLessons } from '@/lib/courses'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminLessons() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin · Lessons</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected.' : 'Scaffold mode — DB connect hone par real save hoga.'} Video URL yahan manually paste hota hai.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div><h2 className="font-bold">Naya lesson add karo</h2><div className="mt-3"><AdminForm endpoint="/api/admin/lessons" buttonLabel="Add lesson" fields={[
          { name: 'course_id', label: 'Course ID', required: true, placeholder: 'e.g. c1' },
          { name: 'title', label: 'Lesson title', required: true },
          { name: 'video_url', label: 'Video URL (YouTube/Drive)', placeholder: 'https://…' },
          { name: 'duration_mins', label: 'Duration (mins)', type: 'number', placeholder: '15' },
          { name: 'order', label: 'Order', type: 'number', placeholder: '1' },
        ]} /></div></div>
        <div><h2 className="font-bold">Existing lessons ({allLessons.length})</h2><ul className="mt-3 max-h-[500px] space-y-2 overflow-auto text-sm">{allLessons.slice(0, 30).map(l => (<li key={l.id} className="glass rounded-xl px-4 py-3"><span className="text-lilac">{l.course_id}</span> · {l.title} <span className="text-white/50">({l.duration_mins} mins{l.is_free ? ' · free' : ''})</span></li>))}</ul><p className="mt-2 text-xs text-white/50">… aur {allLessons.length - 30} aur</p></div>
      </div>
      <div className="glass mt-6 rounded-3xl p-5 text-sm text-white/70">Course IDs: {allCourses.map(c => c.id).join(', ')}</div>
    </div>
  )
}
