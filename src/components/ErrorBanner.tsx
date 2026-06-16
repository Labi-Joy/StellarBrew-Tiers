import type { AppError } from '../lib/errors'

interface Props {
  error: AppError | null
  onDismiss: () => void
}

const FRIENDLY_LABELS: Record<string, string> = {
  WalletNotInstalled: 'Wallet not installed',
  UserRejected: 'Request declined',
  InsufficientBalance: 'Insufficient balance',
  WrongNetwork: 'Wrong network',
  AccountNotFunded: 'Account not funded',
  ContractCallFailed: 'Contract call failed',
  Network: 'Network error',
  NotConfigured: 'Configuration missing',
  Unknown: 'Something went wrong',
}

export default function ErrorBanner({ error, onDismiss }: Props) {
  if (!error) return null
  const label = FRIENDLY_LABELS[error.kind] ?? error.kind
  return (
    <div className="panel mb-4 border-brew-error/40 bg-brew-error/10 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-brew-error text-sm sm:text-base">{label}</p>
          <p className="text-xs sm:text-sm text-brew-text/90 mt-0.5">{error.message}</p>
          {error.kind === 'AccountNotFunded' && (
            <p className="text-[11px] text-brew-muted mt-2">
              Tip: open <span className="font-mono">friendbot.stellar.org/?addr=YOUR_G_ADDRESS</span>.
            </p>
          )}
          {error.details && (
            <details className="mt-2">
              <summary className="cursor-pointer text-[11px] text-brew-muted hover:text-brew-text">
                show technical details
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-brew-bg/60 p-2 text-[11px] text-brew-muted font-mono whitespace-pre-wrap break-all">
                {error.details}
              </pre>
            </details>
          )}
        </div>
        <button onClick={onDismiss} className="text-brew-muted hover:text-brew-text shrink-0">
          ✕
        </button>
      </div>
    </div>
  )
}
