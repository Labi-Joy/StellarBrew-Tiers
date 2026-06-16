import { TIERS, type TierId } from '../lib/config'

interface Props {
  owned: number[] // tier ids the viewer has
  holderCounts: Record<number, number>
  loading: boolean
}

export default function BadgeShelf({ owned, holderCounts, loading }: Props) {
  return (
    <div className="panel p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-brew-muted">
          Your badges
        </h2>
        <span className="text-xs text-brew-muted">
          {owned.length}/{TIERS.length}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {TIERS.map((tier) => {
          const hasIt = owned.includes(tier.id as TierId)
          const total = holderCounts[tier.id] ?? 0
          return (
            <div
              key={tier.id}
              className={`rounded-xl border p-3 text-center transition ${
                hasIt
                  ? 'border-brew-accent/50 bg-brew-accent/5'
                  : 'border-brew-line/60 bg-brew-bg/40 opacity-60'
              }`}
              title={`${tier.name} — earned at ${tier.threshold} cheer${tier.threshold > 1 ? 's' : ''}`}
            >
              <div className="text-2xl sm:text-3xl mb-1">{tier.emoji}</div>
              <div className="text-[11px] sm:text-xs font-semibold">{tier.name}</div>
              <div className="text-[10px] text-brew-muted mt-0.5">
                ≥{tier.threshold} cheer{tier.threshold > 1 ? 's' : ''}
              </div>
              <div className="text-[10px] text-brew-muted mt-1.5">
                {loading ? <span className="skeleton inline-block h-3 w-8" /> : <>{total} holder{total === 1 ? '' : 's'}</>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
