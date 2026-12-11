'use client'
const A=[
  ['✂','Editing'],
  ['✦','AI'],
  ['</>','Website/Coding'],
  ['⌕','Research/Create'],
  ['▶','AI Video'],
  ['🖼','AI Image'],
  ['✎','Writing'],
  ['🎓','Learning'],
] as const;

export default function QuickActions({ onPick }: { onPick?: (label: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {A.map(([i, l]) => (
        <button
          key={l}
          type="button"
          onClick={() => onPick?.(l)}
          title={onPick ? `Suggestion bharo: ${l}` : l}
          className="glass rounded-full px-4 py-2 text-sm font-semibold text-white/90 transition hover:border-fuchsia-400/50 hover:text-white"
        >
          {i} {l}
        </button>
      ))}
    </div>
  );
}
