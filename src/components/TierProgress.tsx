import { calculateTierProgress } from '../lib/tiers'

interface Props {
  cheerCount: number
}

export default function TierProgress({ cheerCount }: Props) {
  const p = calculateTierProgress(cheerCount)
  return (
    <div className="panel p-4 sm:p-5 space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-[11px] sm:text-xs uppercase tracking-wider text-brew-muted">
            Your current tier
          </p>
          <p className="text-xl sm:text-2xl font-semibold">{p.currentTierName}</p>
        </div>
        <p className="text-sm text-brew-muted">{cheerCount} cheer{cheerCount === 1 ? '' : 's'}</p>
      </div>

      {p.nextTier ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-brew-muted">
              Next: <span className="text-brew-text font-semibold">{p.nextTier.name}</span>
            </span>
            <span className="text-brew-muted">
              {p.cheersToNext} to go
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-brew-line/60 overflow-hidden">
            <div
              className="h-full bg-brew-accent transition-all"
              style={{ width: `${p.progressPercent}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="text-sm text-brew-accent">
          🌀 Max tier unlocked. You are bottomless.
        </p>
      )}
    </div>
  )
}
