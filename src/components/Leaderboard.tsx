import type { LeaderboardEntry } from '../lib/contracts'
import { shortenAddress } from '../lib/format'

interface Props {
  entries: LeaderboardEntry[]
  viewerAddress: string | null
  loading: boolean
}

export default function Leaderboard({ entries, viewerAddress, loading }: Props) {
  const top = entries.slice(0, 10)

  if (loading) {
    return (
      <div className="panel p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-brew-muted">
          Top cheerers
        </h2>
        <ul className="space-y-1.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="skeleton h-7 w-full" />
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="panel p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-brew-muted">
          Top cheerers
        </h2>
        <span className="text-xs text-brew-muted">{entries.length} total</span>
      </div>
      {top.length === 0 ? (
        <p className="text-sm text-brew-muted text-center py-4">
          No cheerers yet.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {top.map((e, i) => {
            const isViewer = viewerAddress === e.sender
            return (
              <li
                key={e.sender}
                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm ${
                  isViewer ? 'bg-brew-accent/10 ring-1 ring-brew-accent/30' : ''
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-brew-muted w-5 text-right tabular-nums">{i + 1}</span>
                  <span className="font-mono truncate">{shortenAddress(e.sender, 4, 4)}</span>
                  {isViewer && (
                    <span className="text-[10px] text-brew-accent uppercase tracking-wider">
                      you
                    </span>
                  )}
                </span>
                <span className="font-semibold tabular-nums">{e.count}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
