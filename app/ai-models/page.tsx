import Header from '@/components/Header'
import models from '@/data/ai-models.json'
export default function Page(){
  const list=(models as any[])
  const cats=[...new Set(list.map(m=>m.category).filter(Boolean))]
  return (<div className="mx-auto max-w-6xl px-4 pb-24"><Header/>
    <h1 className="mt-8 text-3xl font-black">AI Models</h1>
    <p className="mt-2 text-white/70">{list.length} models · {cats.join(' · ')}</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((m,i)=>(<article key={i} className="glass rounded-3xl p-5"><div className="text-[11px] font-bold uppercase tracking-widest text-lilac">{m.category}</div><h2 className="mt-1 font-bold">{m.name}</h2><p className="mt-1 text-sm text-white/65">{m.desc}</p>{m.bestFor&&<p className="mt-2 text-xs"><b>Best for:</b> {m.bestFor}</p>}{m.url&&<a href={m.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-lilac">Official site ↗</a>}</article>))}</div>
  </div>)
}
