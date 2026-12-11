import Header from '@/components/Header'
import guides from '@/data/guides.json'
export default function Page(){
  return (<div className="mx-auto max-w-6xl px-4 pb-24"><Header/>
    <h1 className="mt-8 text-3xl font-black">Free Guides</h1>
    <p className="mt-2 text-white/70">{(guides as any[]).length} PDF guides migrated from the old site. PDFs are served from the live site — links open the guide; downloads happen on the old host until Phase 2 storage.</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(guides as any[]).map(g=>(<a key={g.id} href={`https://itsbobby073-dotcom.github.io/basir-tricks-site/${g.pdf}`} target="_blank" rel="noreferrer" className="glass rounded-3xl p-5"><div className="text-[11px] uppercase tracking-widest text-lilac">PDF Guide</div><h2 className="mt-1 font-bold">{g.title}</h2><p className="mt-1 text-xs text-white/50">Open original guide ↗</p></a>))}</div>
  </div>)
}
