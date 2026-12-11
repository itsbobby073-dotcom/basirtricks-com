import Header from '@/components/Header'
import AdminForm from '@/components/AdminForm'
import { liveData } from '@/lib/courses'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminLiveClasses() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin · Live Classes</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected.' : 'Scaffold mode — DB connect hone par real save hoga.'} Zoom/Meet link yahan manually paste hota hai — koi auto-integration nahi.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div><h2 className="font-bold">Nayi live class add karo</h2><div className="mt-3"><AdminForm endpoint="/api/admin/live-classes" buttonLabel="Add live class" fields={[
          { name: 'title', label: 'Title', required: true },
          { name: 'course_id', label: 'Course ID', placeholder: 'e.g. c1' },
          { name: 'platform', label: 'Zoom / Google Meet', placeholder: 'Zoom' },
          { name: 'meeting_url', label: 'Meeting link (manual paste)', placeholder: 'https://zoom.us/j/…' },
          { name: 'date', label: 'Date', type: 'date' },
          { name: 'time', label: 'Time', type: 'time' },
        ]} /></div></div>
        <div><h2 className="font-bold">Upcoming ({liveData.upcoming.length})</h2><ul className="mt-3 space-y-2 text-sm">{liveData.upcoming.map(lc => (<li key={lc.id} className="glass rounded-xl px-4 py-3"><span className="font-bold">{lc.title}</span><div className="text-xs text-white/55">{lc.platform} · {lc.date ? `${lc.date} ${lc.time}` : 'date TBA'} · {lc.meeting_url ? 'link add hai' : 'link pending'}</div></li>))}</ul></div>
      </div>
    </div>
  )
}
