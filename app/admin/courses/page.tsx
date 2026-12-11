import Header from '@/components/Header'
import AdminForm from '@/components/AdminForm'
import { allCourses } from '@/lib/courses'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminCourses() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin · Courses</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected.' : 'Scaffold mode — Supabase connect hone par yahan real save hoga.'} Sirf admin role wale users yahan aayenge.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div><h2 className="font-bold">Naya course add karo</h2><div className="mt-3"><AdminForm endpoint="/api/admin/courses" buttonLabel="Add course" fields={[
          { name: 'title', label: 'Title', required: true, placeholder: 'e.g. CapCut Advanced' },
          { name: 'level', label: 'Level', placeholder: 'Beginner / Intermediate / Advanced' },
          { name: 'category', label: 'Category', placeholder: 'Editing / AI / Design' },
          { name: 'description', label: 'Description', placeholder: 'Course ke baare mein' },
          { name: 'thumbnail_url', label: 'Thumbnail URL', placeholder: 'https://…' },
        ]} /></div></div>
        <div><h2 className="font-bold">Existing courses ({allCourses.length})</h2><ul className="mt-3 space-y-2 text-sm">{allCourses.map(c => (<li key={c.id} className="glass flex justify-between rounded-xl px-4 py-3"><span>{c.num} · {c.title}</span><span className="text-white/50">{c.lessons_count} lessons</span></li>))}</ul></div>
      </div>
    </div>
  )
}
