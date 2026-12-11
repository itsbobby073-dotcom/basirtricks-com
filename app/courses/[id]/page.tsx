import Link from 'next/link'
import Header from '@/components/Header'
import LessonProgress from '@/components/LessonProgress'
import { getCourse, getLessons } from '@/lib/courses'
export default function CourseDetail({ params }: { params: { id: string } }) {
  const course = getCourse(params.id)
  if (!course) return (<div className="mx-auto max-w-4xl px-4 py-12"><Header /><h1 className="mt-8 text-2xl font-black">Course nahi mila</h1><Link href="/courses" className="mt-4 inline-block text-lilac">← Sab courses</Link></div>)
  const lessons = getLessons(course.id)
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24"><Header />
      <Link href="/courses" className="mt-6 text-sm text-lilac">← All courses</Link>
      <div className="glass mt-4 rounded-3xl p-6">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-lilac"><span>{course.num}</span><span>·</span><span>{course.level}</span><span>·</span><span>{course.category}</span></div>
        <h1 className="mt-2 text-3xl font-black">{course.title}</h1>
        <p className="mt-2 text-white/70">{course.description}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="glass rounded-full px-3 py-1.5">{lessons.length} lessons</span><span className="glass rounded-full px-3 py-1.5">{course.duration_mins} mins</span><span className="glass rounded-full px-3 py-1.5">{course.free_lesson_count} free lesson</span><span className="glass rounded-full px-3 py-1.5">Level: {course.level}</span></div>
      </div>
      <h2 className="mt-8 text-xl font-black">Lessons</h2>
      <div className="mt-3 space-y-3">
        {lessons.map(l => (
          <article key={l.id} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-widest text-lilac">Lesson {l.order}{l.is_free ? ' · FREE' : ''}</span><span className="text-xs text-white/50">{l.duration_mins} mins</span></div>
            <h3 className="mt-1 font-bold">{l.title}</h3>
            <p className="mt-1 text-sm text-white/60">{l.video_url ? <a className="text-lilac underline" href={l.video_url} target="_blank" rel="noreferrer">Video kholo ↗</a> : 'Video abhi admin se add hoga — yahan abhi ke liye lesson title + PDF guide kaam karega. Koi fake video nahi hai.'}</p>
          </article>
        ))}
      </div>
      <h2 className="mt-8 text-xl font-black">Track your progress</h2>
      <div className="mt-3"><LessonProgress courseId={course.id} lessonIds={lessons.map(l => l.id)} /></div>
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/live-classes" className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-5 py-3 text-sm font-bold">Live Classes ▸</Link><Link href="/guides" className="glass rounded-full px-5 py-3 text-sm font-bold">Free Guides</Link></div>
    </div>
  )
}
