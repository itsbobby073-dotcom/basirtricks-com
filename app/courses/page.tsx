import Link from 'next/link'
import Header from '@/components/Header'
import { allCourses } from '@/lib/courses'
export default function CoursesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Courses</h1>
      <p className="mt-2 text-white/70">14 video editing + AI courses. Har course mein 4 lessons, pehla lesson free, progress device par save hota hai. Video lessons admin add karega — fake videos nahi hain.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {allCourses.map(c => (
          <Link key={c.id} href={`/courses/${c.id}`} className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-widest text-lilac">{c.num} · {c.level}</span><span className="orb rounded-full px-2 py-1 text-[10px] font-black">{c.category}</span></div>
            <h2 className="mt-2 font-bold">{c.title}</h2>
            <p className="mt-1 text-sm text-white/65">{c.description}</p>
            <p className="mt-3 text-xs text-white/50">4 lessons · {c.duration_mins} mins total · pehla lesson free ▸</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
