import { Networks } from '@stellar/stellar-sdk'

export const CHEER_VAULT_ID = import.meta.env.VITE_CHEER_VAULT_ID
export const BADGE_BOOK_ID = import.meta.env.VITE_BADGE_BOOK_ID
export const RPC_URL =
  import.meta.env.VITE_SOROBAN_RPC_URL ?? 'https://soroban-testnet.stellar.org'
export const NETWORK_PASSPHRASE = Networks.TESTNET

export const STELLAR_EXPERT_TX = 'https://stellar.expert/explorer/testnet/tx'
export const STELLAR_EXPERT_CONTRACT =
  'https://stellar.expert/explorer/testnet/contract'

export const TIERS = [
  { id: 1, name: 'Espresso', threshold: 1, emoji: '☕', color: 'tier-espresso' },
  { id: 2, name: 'Latte', threshold: 5, emoji: '🥛', color: 'tier-latte' },
  { id: 3, name: 'Bottomless', threshold: 15, emoji: '🌀', color: 'tier-bottomless' },
] as const
export type TierId = (typeof TIERS)[number]['id']

const C_ADDR_RE = /^C[A-Z2-7]{55}$/

export function isContractConfigured(): boolean {
  return C_ADDR_RE.test(CHEER_VAULT_ID) && C_ADDR_RE.test(BADGE_BOOK_ID)
}
