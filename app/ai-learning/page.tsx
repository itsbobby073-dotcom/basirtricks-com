import Header from '@/components/Header'
import learning from '@/data/ai-learning.json'
export default function Page(){
  return (<div className="mx-auto max-w-6xl px-4 pb-24"><Header/>
    <h1 className="mt-8 text-3xl font-black">AI Learning</h1>
    <p className="mt-2 text-white/70">5 steps — chota content, roz practice, AI ko tool samjhein, review, share.</p>
    <div className="mt-6 grid gap-3 md:grid-cols-5">{(learning as any[]).map(s=>(<article key={s.step} className="glass rounded-3xl p-5"><div className="orb flex h-10 w-10 items-center justify-center rounded-full font-black">{s.step}</div><h2 className="mt-3 text-sm font-bold">{s.title}</h2><p className="mt-1 text-xs leading-5 text-white/65">{s.desc}</p></article>))}</div>
  </div>)
}
