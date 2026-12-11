import Header from '@/components/Header'
import { PROMPT_BUNDLES } from '@/data/prompts'
export default function Page(){
  const total=PROMPT_BUNDLES.reduce((a,b)=>a+b.items.length,0)
  return (<div className="mx-auto max-w-6xl px-4 pb-24"><Header/>
    <h1 className="mt-8 text-3xl font-black">470 AI Prompts</h1>
    <p className="mt-2 text-white/70">{PROMPT_BUNDLES.length} bundles · {total} prompts — copy-paste ready. Formula: subject + scene + light + camera + style + format.</p>
    {PROMPT_BUNDLES.map(b=>(<section key={b.key} className="mt-8"><h2 className="text-xl font-black">{b.label} <span className="text-sm font-normal text-white/60">({b.items.length})</span></h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{b.items.slice(0,6).map(it=>(<div key={it.t} className="glass rounded-2xl p-4"><div className="text-xs font-bold text-lilac">{it.t}</div><p className="mt-1 text-xs leading-5 text-white/70">{it.p}</p></div>))}</div><p className="mt-2 text-xs text-white/50">+{b.items.length-6>0?b.items.length-6:0} more in this bundle — browser UI filter Phase 1 mein.</p></section>))}
  </div>)
}
