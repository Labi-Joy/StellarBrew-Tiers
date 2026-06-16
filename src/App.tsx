import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header'
import CheerForm from './components/CheerForm'
import CheerWall from './components/CheerWall'
import Leaderboard from './components/Leaderboard'
import BadgeShelf from './components/BadgeShelf'
import TierProgress from './components/TierProgress'
import LiveStatus from './components/LiveStatus'
import ErrorBanner from './components/ErrorBanner'
import TxStatus, { type TxStatusValue } from './components/TxStatus'
import ContractInfo from './components/ContractInfo'
import { useWallet } from './hooks/useWallet'
import { useTiersStream } from './hooks/useTiersStream'
import { sendCheer } from './lib/contracts'
import { isContractConfigured } from './lib/config'
import { calculateTierProgress } from './lib/tiers'
import { AppError, classifyError } from './lib/errors'

export default function App() {
  const wallet = useWallet()
  const stream = useTiersStream(wallet.address)
  const [txStatus, setTxStatus] = useState<TxStatusValue>({ phase: 'idle' })
  const [sendError, setSendError] = useState<AppError | null>(null)
  const awaitingRef = useRef<{ sender: string; message: string; hash: string } | null>(null)

  const handleSend = useCallback(
    async (message: string) => {
      if (!wallet.address) return
      setSendError(null)
      setTxStatus({ phase: 'simulating' })
      stream.optimisticAdd(wallet.address, message)
      try {
        setTxStatus({ phase: 'signing' })
        const result = await sendCheer(wallet.address, message)
        awaitingRef.current = { sender: wallet.address, message, hash: result.hash }
        setTxStatus({ phase: 'submitted', hash: result.hash })
      } catch (e) {
        stream.revertOptimistic(wallet.address, message)
        const err = classifyError(e)
        setSendError(err)
        setTxStatus({ phase: 'failed', message: err.message })
      }
    },
    [wallet.address, stream],
  )

  // When the event poller picks up our awaited cheer (matched by sender + msg),
  // flip the transaction status to success, and surface a tier-unlock signal.
  useEffect(() => {
    const awaiting = awaitingRef.current
    if (!awaiting) return
    const confirmed = stream.cheers.find(
      (c) =>
        !c.pending && c.sender === awaiting.sender && c.message === awaiting.message,
    )
    if (!confirmed) return

    // Did this cheer also unlock a new tier? Check the user's current count.
    const justCrossed = [1, 5, 15].includes(stream.viewerCheerCount)
    setTxStatus({
      phase: 'success',
      hash: confirmed.txHash ?? awaiting.hash,
      tierUnlocked: justCrossed
        ? calculateTierProgress(stream.viewerCheerCount).currentTierId || undefined
        : undefined,
    })
    awaitingRef.current = null
  }, [stream.cheers, stream.viewerCheerCount])

  const sending =
    txStatus.phase === 'simulating' ||
    txStatus.phase === 'signing' ||
    txStatus.phase === 'submitted'

  return (
    <div className="mx-auto max-w-3xl px-3 sm:px-4 pb-16">
      <Header wallet={wallet} onConnect={wallet.connect} onDisconnect={wallet.disconnect} />

      {!isContractConfigured() && (
        <div className="panel mb-4 p-3 sm:p-4 text-xs sm:text-sm border-brew-error/40 bg-brew-error/10">
          <strong>Setup needed:</strong> set <code>VITE_CHEER_VAULT_ID</code> and{' '}
          <code>VITE_BADGE_BOOK_ID</code> in your <code>.env</code> file.
        </div>
      )}

      <ErrorBanner error={wallet.error} onDismiss={wallet.clearError} />
      <ErrorBanner error={sendError} onDismiss={() => setSendError(null)} />

      <main className="grid gap-3 sm:gap-4">
        {/* Top row — wallet-specific */}
        <section className="grid gap-3 sm:gap-4 sm:grid-cols-[1fr_1fr]">
          <TierProgress cheerCount={stream.viewerCheerCount} />
          <BadgeShelf
            owned={stream.badges}
            holderCounts={stream.holderCounts}
            loading={stream.loading}
          />
        </section>

        {/* Cheer form */}
        <section className="panel p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold">Leave a cheer</h2>
              <p className="text-xs sm:text-sm text-brew-muted">
                Each cheer is a Soroban contract call. Cross the right thresholds and
                CheerVault grants you a tier badge in BadgeBook.
              </p>
            </div>
            <LiveStatus liveStatus={stream.liveStatus} />
          </div>

          <CheerForm disabled={!wallet.address} sending={sending} onSend={handleSend} />

          <TxStatus status={txStatus} onDismiss={() => setTxStatus({ phase: 'idle' })} />
        </section>

        {/* Bottom row — community */}
        <section className="grid gap-3 sm:gap-4 sm:grid-cols-[1fr_1fr]">
          <Leaderboard
            entries={stream.leaderboard}
            viewerAddress={wallet.address}
            loading={stream.loading}
          />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-brew-muted">
                Recent cheers
              </h2>
              <span className="text-xs text-brew-muted">
                {stream.cheers.filter((c) => !c.pending).length} on-chain
              </span>
            </div>
            <CheerWall cheers={stream.cheers} loading={stream.loading} />
          </div>
        </section>
      </main>

      <ContractInfo />
    </div>
  )
}
