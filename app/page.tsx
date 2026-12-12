import Link from 'next/link'
import Header from '@/components/Header'
import Orb from '@/components/Orb'
import QuickActions from '@/components/QuickActions'
import classes from '@/data/classes.json'
import { CATEGORIES, byCategory } from '@/lib/tools'
import skills from '@/data/skills.json'
export default function Home(){
  return (<div className="mx-auto max-w-6xl px-4 pb-24">
    <Header/>
    <section className="relative mt-8 overflow-hidden rounded-bub bg-gradient-to-b from-deep to-ink p-6 shadow-card md:p-10">
      <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-violet2/30 blur-3xl"/>
      <div className="relative flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="glass inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-widest text-lilac">Free Guides · Live Zoom Classes</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight md:text-6xl">Basir Tricks</h1>
          <p className="mt-2 text-white/75">Video Editor · Motion Designer · AI Creator</p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">Video editing, AI tools aur live classes — mobile-first platform. 14 classes, 23+ guides, 470 prompts, 27 AI models, AI Learning — sab ek jagah.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/classes" className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-6 py-3 font-bold text-white shadow-orb">Browse 14 Classes</Link>
            <Link href="/guides" className="glass rounded-full px-6 py-3 font-bold">Free Guides</Link>
            <Link href="/assistant" className="glass rounded-full px-6 py-3 font-bold">Basir AI ▸</Link>
          </div>
          <div className="mt-6 grid grid-cols-4 gap-3 text-center">
            {[['14','Classes'],['23+','Guides'],['470','Prompts'],['27','AI Models']].map(([n,l])=>(<div key={l} className="glass rounded-2xl py-3"><div className="text-2xl font-black">{n}</div><div className="text-[11px] uppercase tracking-widest text-white/60">{l}</div></div>))}
          </div>
        </div>
        <div className="flex flex-col items-center gap-3"><Orb size={110}/><p className="text-xs uppercase tracking-[.25em] text-lilac/80">Basir AI</p></div>
      </div>
    </section>
    <section className="mt-8"><h2 className="text-xs font-bold uppercase tracking-[.25em] text-lilac">Quick actions — Basir AI</h2><div className="mt-3"><QuickActions/></div></section>
    <section className="mt-10"><div className="flex items-end justify-between"><h2 className="text-2xl font-black">14 Zoom Classes</h2><Link className="text-sm text-lilac" href="/classes">All classes ▸</Link></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{classes.slice(0,6).map(c=>(<Link key={c.id} href="/classes" className="glass rounded-3xl p-5"><div className="text-[11px] font-bold uppercase tracking-widest text-lilac">{c.num} · {c.level}</div><h3 className="mt-1 font-bold">{c.title}</h3><p className="mt-1 text-sm text-white/65">{c.desc}</p></Link>))}</div>
    </section>
    <section className="mt-10"><h2 className="text-2xl font-black">Apps I Edit With</h2><div className="mt-4 flex flex-wrap gap-3">{(skills as any[]).map(s=>(<div key={s.name} className="glass flex items-center gap-3 rounded-full py-2 pl-2 pr-5"><span className="orb flex h-10 w-10 items-center justify-center rounded-full text-xs font-black">{s.ab}</span><span className="text-sm font-semibold">{s.name}</span></div>))}</div></section>
    <section className="mt-10"><div className="flex items-end justify-between"><h2 className="text-2xl font-black">AI Tools Directory</h2><Link className="text-sm text-lilac" href="/tools">All tools ▸</Link></div>
      <p className="mt-2 text-sm text-white/65">9 categories — writing, image, video, voice, coding, research, productivity, design, automation. Voice bhi live: Basir AI chat mein 🎤/🔊 (browser voice).</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{CATEGORIES.slice(0,6).map(cat=>(<Link key={cat} href="/tools" className="glass rounded-3xl p-5"><div className="text-[11px] font-bold uppercase tracking-widest text-lilac">{cat}</div><div className="mt-2 flex flex-wrap gap-1">{byCategory(cat).slice(0,3).map(x=>(<span key={x.id} className="rounded-full border border-white/15 px-2 py-0.5 text-xs">{x.name}</span>))}</div></Link>))}</div>
    </section>
    <section className="mt-10 glass rounded-3xl p-6"><h2 className="text-2xl font-black">Next Live Class</h2><p className="mt-2 text-white/70">Zoom link kabhi public page par nahi hota — sirf sign-up students ko WhatsApp par milta hai. Phase 1 mein auth + class schedule live hoga.</p><div className="mt-4 flex gap-3"><Link href="/classes" className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-5 py-3 text-sm font-bold">Live Classes</Link><a href="https://wa.me/923703202242" target="_blank" className="glass rounded-full px-5 py-3 text-sm font-bold">WhatsApp</a></div></section>
    <footer className="mt-10 border-t border-white/10 pt-6 text-xs text-white/50">Basir Tricks · BasirTricks.com · Phase 5 — Voice + Tools + Admin polish · Next.js 14 + TypeScript + Tailwind · Old GitHub Pages site bilkul alag hai, untouched.</footer>
  </div>)
}
