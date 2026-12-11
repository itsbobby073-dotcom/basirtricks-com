import Link from 'next/link'
export default function Header(){
  return (<header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
      <Link href="/" className="flex items-center gap-3">
        <span className="orb flex h-10 w-10 items-center justify-center rounded-full text-lg font-black text-white shadow-orb">✦</span>
        <span className="leading-tight"><span className="block font-extrabold tracking-tight">Basir Tricks</span><span className="block text-[11px] uppercase tracking-[.22em] text-lilac/80">BasirTricks.com</span></span>
      </Link>
      <nav className="hidden items-center gap-5 text-sm text-white/75 md:flex">
        <Link href="/classes">Classes</Link><Link href="/courses">Courses</Link><Link href="/live-classes">Live Classes</Link><Link href="/guides">Guides</Link><Link href="/prompts">Prompts</Link><Link href="/ai-models">AI Models</Link><Link href="/ai-learning">AI Learning</Link><Link href="/memory">Memory</Link><Link href="/tools">Tools</Link>
        <Link href="/login">Login</Link><Link href="/signup">Sign up</Link>
      </nav>
      <div className="flex gap-2">
        <Link href="/assistant" className="rounded-full bg-gradient-to-r from-violet2 to-fuchsia-500 px-4 py-2 text-sm font-bold text-white shadow-orb">Basir AI ▸</Link>
      </div>
    </div>
    <nav className="flex gap-2 overflow-x-auto px-4 pb-3 text-xs md:hidden no-scrollbar">
      <Link href="/classes" className="glass rounded-full px-3 py-1.5">Classes</Link><Link href="/courses" className="glass rounded-full px-3 py-1.5">Courses</Link><Link href="/live-classes" className="glass rounded-full px-3 py-1.5">Live Classes</Link><Link href="/guides" className="glass rounded-full px-3 py-1.5">Guides</Link><Link href="/prompts" className="glass rounded-full px-3 py-1.5">Prompts</Link><Link href="/ai-models" className="glass rounded-full px-3 py-1.5">AI Models</Link><Link href="/ai-learning" className="glass rounded-full px-3 py-1.5">AI Learning</Link><Link href="/memory" className="glass rounded-full px-3 py-1.5">Memory</Link><Link href="/tools" className="glass rounded-full px-3 py-1.5">Tools</Link>
      <Link href="/login" className="glass rounded-full px-3 py-1.5">Login</Link><Link href="/signup" className="glass rounded-full px-3 py-1.5">Sign up</Link><Link href="/dashboard" className="glass rounded-full px-3 py-1.5">Dashboard</Link>
    </nav>
  </header>)
}
