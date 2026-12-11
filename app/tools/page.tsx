import Link from 'next/link'
import Header from '@/components/Header'
import { allTools, CATEGORIES, byCategory } from '@/lib/tools'
export const metadata = { title: 'AI Tools Directory — Basir Tricks' }
export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">AI Tools Directory</h1>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-white/60">9 categories, {allTools.length} tools — har tool ka naam, kaam, features aur access link. Admin /admin/tools se naye tools add kar sakta hai (code change kiye baghair).</p>
      {CATEGORIES.map(cat => (
        <section key={cat} className="mt-10">
          <h2 className="text-xl font-black">{cat}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {byCategory(cat).map(t => (
              <div key={t.id} className="glass rounded-3xl p-5">
                <h3 className="font-bold">{t.name}</h3>
                <p className="mt-1 text-sm leading-6 text-white/65">{t.description}</p>
                <p className="mt-2 text-xs text-lilac">{t.features.join(' · ')}</p>
                <div className="mt-3 flex gap-2 text-xs font-bold">
                  <Link href={t.tutorial} className="glass rounded-full px-3 py-1.5">Tutorial ▸</Link>
                  {t.link ? <a href={t.link} target="_blank" rel="noreferrer" className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-3 py-1.5 text-white">Open tool ▸</a> : <span className="rounded-full border border-white/15 px-3 py-1.5 text-white/50">Link jald</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
