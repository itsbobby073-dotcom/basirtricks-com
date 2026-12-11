import Link from 'next/link'
import Header from '@/components/Header'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminPage() {
  const cards: [string, string, string][] = [
    ['Courses', '/admin/courses', 'Add / manage courses'],
    ['Lessons', '/admin/lessons', 'Video URL + order manage'],
    ['Live Classes', '/admin/live-classes', 'Schedule + manual Zoom/Meet link'],
    ['AI Tools', '/admin/tools', '9 categories — add / manage tools'],
    ['Announcements', '/admin/announcements', 'Publish site announcements'],
    ['Users', '/admin/users', 'User list + roles (DB live par)'],
    ['AI Monitor', '/admin/ai-monitor', 'Provider health + usage + errors'],
  ]
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected — admin actions live honge.' : 'Scaffold mode — Supabase connect hone par admin data live hoga.'} Sirf admin role wale users aayenge.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">{cards.map(([t, h, d]) => (<Link key={t} href={h} className="glass rounded-3xl p-5"><div className="font-bold">{t}</div><div className="mt-1 text-sm text-white/60">{d}</div></Link>))}</div>
      <div className="glass mt-6 rounded-3xl p-5 text-sm leading-6 text-white/75"><p>Security: role check server-side hoga, ordinary users ko admin routes nahi dikhenge. API keys kabhi frontend ya chat mein nahi.</p><p className="mt-2">Paid/integration note: Zoom/Meet auto-integration nahi hai — admin link manually paste karta hai. Koi paid service chal nahi rahi.</p></div>
    </div>
  )
}
