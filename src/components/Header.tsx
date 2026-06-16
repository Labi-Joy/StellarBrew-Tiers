import WalletButton from './WalletButton'
import type { WalletInfo } from '../hooks/useWallet'

interface Props {
  wallet: WalletInfo
  onConnect: () => void
  onDisconnect: () => void
}

export default function Header({ wallet, onConnect, onDisconnect }: Props) {
  return (
    <header className="sticky top-0 z-30 -mx-3 sm:-mx-4 px-3 sm:px-4 py-3 sm:py-4 bg-brew-bg/80 backdrop-blur border-b border-brew-line/60 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl bg-brew-panel border border-brew-line text-lg sm:text-xl shrink-0">
          🎖️
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold leading-tight truncate">
            StellarBrew Tiers
          </h1>
          <p className="hidden xs:block text-[11px] sm:text-xs text-brew-muted leading-tight truncate">
            Earn tier badges by cheering on testnet
          </p>
        </div>
      </div>
      <WalletButton wallet={wallet} onConnect={onConnect} onDisconnect={onDisconnect} />
    </header>
  )
}
