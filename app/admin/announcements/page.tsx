import Header from '@/components/Header'
import AdminForm from '@/components/AdminForm'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminAnnouncements() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin · Announcements</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected.' : 'Scaffold mode — Supabase connect hone par announcements live hongi.'} Announcement sirf admin role wale users bana sakte hain.</p>
      <div className="mt-6"><AdminForm endpoint="/api/admin/announcements" buttonLabel="Publish announcement" fields={[
        { name: 'title', label: 'Title', required: true, placeholder: 'e.g. Kal 8 baje live class' },
        { name: 'body', label: 'Details', placeholder: 'Announcement ki details' },
      ]} /></div>
    </div>
  )
}
