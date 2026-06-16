import {
  BADGE_BOOK_ID,
  CHEER_VAULT_ID,
  STELLAR_EXPERT_CONTRACT,
} from '../lib/config'
import { shortenAddress } from '../lib/format'

export default function ContractInfo() {
  return (
    <div className="mt-8 sm:mt-12 text-center text-[11px] sm:text-xs text-brew-muted space-y-1.5">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>
          CheerVault:{' '}
          <a
            href={`${STELLAR_EXPERT_CONTRACT}/${CHEER_VAULT_ID}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-brew-accent hover:underline"
          >
            {shortenAddress(CHEER_VAULT_ID, 8, 4)} ↗
          </a>
        </span>
        <span>
          BadgeBook:{' '}
          <a
            href={`${STELLAR_EXPERT_CONTRACT}/${BADGE_BOOK_ID}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-brew-accent hover:underline"
          >
            {shortenAddress(BADGE_BOOK_ID, 8, 4)} ↗
          </a>
        </span>
      </div>
      <div>Stellar testnet · Soroban · StellarWalletsKit</div>
    </div>
  )
}
