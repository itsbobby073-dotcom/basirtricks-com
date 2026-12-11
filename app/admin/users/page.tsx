import Header from '@/components/Header'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminUsers() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin · Users</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected — user list neeche live aayegi.' : 'Scaffold mode — Supabase connect hone par user list live aayegi.'}</p>
      <div className="glass mt-6 rounded-3xl p-5 text-sm leading-6 text-white/75">
        <p>Yahan admin users ki list, role (user/admin), course progress aur AI usage per-user dikhega — sab server-side role-gated. Ordinary users ko ye data kabhi nahi dikhega.</p>
        <p className="mt-2">Abhi koi user data delete/reset nahi hoga — list karna Phase 6 (production) mein DB live ke saath activate hoga.</p>
      </div>
    </div>
  )
}
