import { STELLAR_EXPERT_TX } from '../lib/config'

export type TxStatusValue =
  | { phase: 'idle' }
  | { phase: 'simulating' }
  | { phase: 'signing' }
  | { phase: 'submitted'; hash: string }
  | { phase: 'success'; hash: string; tierUnlocked?: number }
  | { phase: 'failed'; message: string }

interface Props {
  status: TxStatusValue
  onDismiss: () => void
}

export default function TxStatus({ status, onDismiss }: Props) {
  if (status.phase === 'idle') return null

  if (status.phase === 'success') {
    return (
      <div className="rounded-xl border border-brew-success/40 bg-brew-success/10 p-3 sm:p-4 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-brew-success text-sm sm:text-base">
            ✅ Cheer confirmed on-chain
            {status.tierUnlocked ? ' • new tier badge minted!' : ''}
          </p>
          <button onClick={onDismiss} className="text-brew-muted hover:text-brew-text">✕</button>
        </div>
        <p className="text-[11px] text-brew-muted break-all font-mono">{status.hash}</p>
        <a
          href={`${STELLAR_EXPERT_TX}/${status.hash}`}
          target="_blank"
          rel="noreferrer"
          className="inline-block text-sm text-brew-accent hover:underline"
        >
          View on Stellar Expert ↗
        </a>
      </div>
    )
  }

  if (status.phase === 'failed') {
    return (
      <div className="rounded-xl border border-brew-error/40 bg-brew-error/10 p-3 sm:p-4 space-y-1">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-brew-error text-sm sm:text-base">⚠️ Cheer failed</p>
          <button onClick={onDismiss} className="text-brew-muted hover:text-brew-text">✕</button>
        </div>
        <p className="text-xs sm:text-sm break-words">{status.message}</p>
      </div>
    )
  }

  const label =
    status.phase === 'simulating'
      ? 'Simulating transaction…'
      : status.phase === 'signing'
        ? 'Waiting for wallet signature…'
        : 'Submitted — waiting for ledger confirmation…'

  return (
    <div className="rounded-xl border border-brew-line bg-brew-panel/60 p-3 sm:p-4 flex items-center gap-3">
      <span className="h-2 w-2 rounded-full bg-brew-accent animate-pulseDot shrink-0" />
      <span className="text-xs sm:text-sm flex-1 truncate">{label}</span>
      {'hash' in status && (
        <a
          href={`${STELLAR_EXPERT_TX}/${status.hash}`}
          target="_blank"
          rel="noreferrer"
          className="text-[11px] text-brew-accent hover:underline font-mono shrink-0"
        >
          {status.hash.slice(0, 8)}… ↗
        </a>
      )}
    </div>
  )
}
