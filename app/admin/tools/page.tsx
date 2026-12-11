import Header from '@/components/Header'
import AdminForm from '@/components/AdminForm'
import { allTools, CATEGORIES } from '@/lib/tools'
import { supabaseConfigured } from '@/lib/supabase/client'
export default function AdminTools() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24"><Header />
      <h1 className="mt-8 text-3xl font-black">Admin · AI Tools</h1>
      <p className="mt-1 text-sm text-white/60">{supabaseConfigured ? 'DB connected.' : 'Scaffold mode — Supabase connect hone par yahan real save hoga.'} Categories: {CATEGORIES.join(', ')}.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div><h2 className="font-bold">Naya tool add karo</h2><div className="mt-3"><AdminForm endpoint="/api/admin/tools" buttonLabel="Add tool" fields={[
          { name: 'name', label: 'Tool name', required: true, placeholder: 'e.g. Runway' },
          { name: 'category', label: 'Category (exact)', required: true, placeholder: CATEGORIES[0] },
          { name: 'description', label: 'Description', placeholder: 'Tool kya karta hai' },
          { name: 'features', label: 'Features (comma separated)', placeholder: 'Feature 1, Feature 2' },
          { name: 'tutorial', label: 'Tutorial link (/path)', placeholder: '/ai-learning' },
          { name: 'link', label: 'Tool link (https://…)', placeholder: 'https://…' },
        ]} /></div></div>
        <div><h2 className="font-bold">Existing tools ({allTools.length})</h2><ul className="mt-3 space-y-2 text-sm">{allTools.map(t => (<li key={t.id} className="glass flex justify-between rounded-xl px-4 py-3"><span>{t.name}</span><span className="text-white/50">{t.category}</span></li>))}</ul></div>
      </div>
    </div>
  )
}
