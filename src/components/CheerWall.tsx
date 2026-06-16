import type { DisplayCheer } from '../hooks/useTiersStream'
import { STELLAR_EXPERT_TX } from '../lib/config'
import { shortenAddress, timeAgo } from '../lib/format'

interface Props {
  cheers: DisplayCheer[]
  loading: boolean
}

export default function CheerWall({ cheers, loading }: Props) {
  if (loading) {
    return (
      <ul className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <li key={i} className="panel p-4 space-y-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-4 w-3/4" />
          </li>
        ))}
      </ul>
    )
  }

  if (cheers.length === 0) {
    return (
      <div className="panel p-6 text-center text-brew-muted text-sm">
        No cheers yet. Be the first to leave one.
      </div>
    )
  }

  return (
    <ul className="space-y-2">
      {cheers.map((c, i) => (
        <li
          key={`${c.txHash ?? 'pending'}-${i}`}
          className={`panel p-3 sm:p-4 ${
            c.isNew ? 'animate-slideIn ring-1 ring-brew-accent/40' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-brew-muted mb-1">
            <span className="font-mono truncate">{shortenAddress(c.sender, 4, 4)}</span>
            <span className="flex items-center gap-2 shrink-0">
              {c.pending && (
                <span className="flex items-center gap-1 text-brew-warn">
                  <span className="h-1.5 w-1.5 rounded-full bg-brew-warn animate-pulseDot" />
                  pending
                </span>
              )}
              <span>{timeAgo(c.timestamp)}</span>
              {c.txHash && (
                <a
                  href={`${STELLAR_EXPERT_TX}/${c.txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brew-accent hover:underline"
                >
                  tx ↗
                </a>
              )}
            </span>
          </div>
          <p className="text-sm break-words">{c.message}</p>
        </li>
      ))}
    </ul>
  )
}
