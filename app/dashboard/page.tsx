import Link from 'next/link'

export default function DashboardPage() {
  const cards = [
    ['Saved courses', '/courses', '14 courses · lesson progress device par save'],
    ['Live classes', '/live-classes', 'Upcoming + recordings + announcements'],
    ['Basir AI history', '/assistant', 'Phase 4: DB conversations + memories (device fallback)'],
    ['Profile & memory', '/memory', 'Memories review/edit/delete + language pref'],
    ['AI usage', '/dashboard', 'Usage logs + cost yahan dikhenge'],
  ]
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 pb-24">
      <h1 className="text-3xl font-black">Dashboard</h1>
      <p className="mt-1 text-sm text-white/60">Login ke baad tumhara personal space — Phase 4 memory ready.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {cards.map(([t, h, d]) => (
          <Link key={t} href={h} className="glass rounded-3xl p-5">
            <div className="font-bold">{t}</div>
            <div className="mt-1 text-sm text-white/60">{d}</div>
          </Link>
        ))}
      </div>
      <form action="/api/auth/logout" method="post" className="mt-6">
        <button className="glass rounded-full px-6 py-3 text-sm font-bold">Logout</button>
      </form>
    </div>
  )
}
