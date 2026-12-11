import Link from 'next/link'
import Header from '@/components/Header'
import { liveData, getCourse } from '@/lib/courses'
export default function LiveClassesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Live Classes</h1>
      <p className="mt-2 max-w-2xl text-white/70">Upcoming live classes, schedule, recordings aur announcements. Zoom/Meet link admin manually add karta hai aur sirf signed-up students ko WhatsApp par milta hai — kabhi public nahi.</p>
      <h2 className="mt-8 text-xl font-black">Upcoming</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {liveData.upcoming.map(lc => { const c = getCourse(lc.course_id); return (
          <article key={lc.id} className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-widest text-lilac">{lc.platform}</span><span className="orb rounded-full px-2 py-1 text-[10px] font-black">{lc.status}</span></div>
            <h3 className="mt-2 font-bold">{lc.title}</h3>
            <p className="mt-1 text-sm text-white/60">{lc.date ? `${lc.date} · ${lc.time} (${lc.timezone})` : 'Date/time: admin set karega — abhi TBA'}</p>
            <p className="mt-2 text-sm text-white/70">{lc.meeting_url ? <a className="text-lilac underline" href={lc.meeting_url} target="_blank" rel="noreferrer">Join link ↗</a> : 'Join link: abhi add nahi hua — sign up karo, WhatsApp par milega.'}</p>
            <p className="mt-2 text-xs text-white/50">{lc.note}</p>
            {c && <Link href={`/courses/${c.id}`} className="mt-3 inline-block text-sm font-bold text-lilac">Course kholo ▸</Link>}
          </article>)})}
      </div>
      <h2 className="mt-8 text-xl font-black">Schedule</h2>
      <div className="glass mt-3 rounded-3xl p-5 text-sm text-white/70">Schedule yahan admin calendar se aayega. Abhi ke liye sab 14 classes ka catalog Courses page par hai. Koi fake date/time nahi dikhayi ja rahi — jab admin date set karega tabhi aayegi.</div>
      <h2 className="mt-8 text-xl font-black">Recordings</h2>
      {liveData.recordings.length === 0 ? (
        <div className="glass mt-3 rounded-3xl p-5 text-sm text-white/70">Abhi koi recorded class nahi hai. Pehli live class ke baad recording yahan ayegi.</div>
      ) : null}
      <h2 className="mt-8 text-xl font-black">Announcements</h2>
      <div className="mt-3 space-y-3">{liveData.announcements.map(a => (<div key={a.id} className="glass rounded-2xl p-5"><div className="font-bold">{a.title}</div><div className="mt-1 text-sm text-white/65">{a.body}</div></div>))}</div>
    </div>
  )
}
