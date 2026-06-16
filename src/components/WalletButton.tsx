import type { WalletInfo } from '../hooks/useWallet'
import { shortenAddress } from '../lib/format'

interface Props {
  wallet: WalletInfo
  onConnect: () => void
  onDisconnect: () => void
}

export default function WalletButton({ wallet, onConnect, onDisconnect }: Props) {
  if (!wallet.address) {
    return (
      <button
        onClick={onConnect}
        disabled={wallet.isConnecting}
        className="btn-primary text-xs sm:text-sm shrink-0"
      >
        {wallet.isConnecting ? 'Opening…' : 'Connect Wallet'}
      </button>
    )
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <span className="hidden md:inline-flex items-center gap-2 rounded-xl border border-brew-line bg-brew-panel/70 px-3 py-2 text-xs font-mono">
        <span className="h-2 w-2 rounded-full bg-brew-success" />
        {shortenAddress(wallet.address)}
      </span>
      <button onClick={onDisconnect} className="btn-ghost text-xs sm:text-sm">
        Disconnect
      </button>
    </div>
  )
}
