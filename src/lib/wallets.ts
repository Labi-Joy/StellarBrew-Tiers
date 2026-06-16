import {
  StellarWalletsKit,
  WalletNetwork,
  allowAllModules,
  FREIGHTER_ID,
} from '@creit.tech/stellar-wallets-kit'

const STORAGE_KEY = 'stellarbrew-tiers:wallet-id'

let kit: StellarWalletsKit | null = null

export function getKit(): StellarWalletsKit {
  if (kit) return kit
  kit = new StellarWalletsKit({
    network: WalletNetwork.TESTNET,
    selectedWalletId: localStorage.getItem(STORAGE_KEY) ?? FREIGHTER_ID,
    modules: allowAllModules(),
  })
  return kit
}

export function persistSelectedWallet(walletId: string) {
  localStorage.setItem(STORAGE_KEY, walletId)
}

export function getPersistedWalletId(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

export function clearPersistedWallet() {
  localStorage.removeItem(STORAGE_KEY)
}
