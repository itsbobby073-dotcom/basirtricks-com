import Header from '@/components/Header'
import classes from '@/data/classes.json'
import Link from 'next/link'
export default function Page(){
  return (<div className="mx-auto max-w-6xl px-4 pb-24"><Header/>
    <h1 className="mt-8 text-3xl font-black">14 Zoom Classes</h1>
    <p className="mt-2 text-white/70">Ek dafa Sign Up, phir har class par click karke guide kholo. Zoom link sirf signed-up students ko milta hai — kabhi public nahi. (Phase 1: auth + schedule live hoga)</p>
    <div className="mt-6 flex gap-2 text-xs"><span className="glass rounded-full bg-white px-3 py-1.5 font-bold text-ink">All</span><span className="glass rounded-full px-3 py-1.5">Beginner</span><span className="glass rounded-full px-3 py-1.5">Intermediate</span><span className="glass rounded-full px-3 py-1.5">AI</span></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(classes as any[]).map(c=>(<Link key={c.id} href={`/courses/${c.id}`} className="glass block rounded-3xl p-5"><div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-widest text-lilac">{c.num} · {c.level}</span><span className="orb rounded-full px-2 py-1 text-[10px] font-black">{c.tag}</span></div><h2 className="mt-2 font-bold">{c.title}</h2><p className="mt-1 text-sm text-white/65">{c.desc}</p><p className="mt-3 text-xs text-lilac">Course detail + lessons kholo ▸</p></Link>))}</div>
  </div>)
}
