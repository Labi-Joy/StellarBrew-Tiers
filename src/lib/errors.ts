export type AppErrorKind =
  | 'WalletNotInstalled'
  | 'UserRejected'
  | 'InsufficientBalance'
  | 'WrongNetwork'
  | 'AccountNotFunded'
  | 'ContractCallFailed'
  | 'Network'
  | 'NotConfigured'
  | 'Unknown'

export class AppError extends Error {
  kind: AppErrorKind
  details?: string

  constructor(kind: AppErrorKind, message: string, details?: string) {
    super(message)
    this.kind = kind
    this.details = details
    this.name = 'AppError'
  }
}

const REJECT_PATTERNS = [
  /user.*reject/i,
  /user.*declin/i,
  /rejected by user/i,
  /denied/i,
  /not authorised/i,
  /cancelled/i,
]
const NOT_INSTALLED_PATTERNS = [
  /not installed/i,
  /no extension/i,
  /please install/i,
  /not found in this browser/i,
  /no wallet/i,
]
const INSUFFICIENT_PATTERNS = [
  /insufficient/i,
  /tx_insufficient_balance/i,
  /op_low_reserve/i,
  /op_underfunded/i,
]
const ACCOUNT_NOT_FUNDED_PATTERNS = [/account not found/i, /not_found/i, /404/]
const WRONG_NETWORK_PATTERNS = [/network.*mismatch/i, /wrong.*network/i]

export function classifyError(err: unknown): AppError {
  if (err instanceof AppError) return err
  const raw = err instanceof Error ? err.message : String(err ?? '')

  if (REJECT_PATTERNS.some((r) => r.test(raw))) {
    return new AppError('UserRejected', 'You declined the request in your wallet.', raw)
  }
  if (NOT_INSTALLED_PATTERNS.some((r) => r.test(raw))) {
    return new AppError(
      'WalletNotInstalled',
      "That wallet isn't installed in this browser.",
      raw,
    )
  }
  if (INSUFFICIENT_PATTERNS.some((r) => r.test(raw))) {
    return new AppError(
      'InsufficientBalance',
      'Not enough XLM to cover the transaction fee.',
      raw,
    )
  }
  if (ACCOUNT_NOT_FUNDED_PATTERNS.some((r) => r.test(raw))) {
    return new AppError(
      'AccountNotFunded',
      'Your wallet has never been funded on testnet. Use Friendbot to grab some testnet XLM.',
      raw,
    )
  }
  if (WRONG_NETWORK_PATTERNS.some((r) => r.test(raw))) {
    return new AppError('WrongNetwork', 'Wrong network — switch to TESTNET.', raw)
  }
  if (/failed to fetch|networkerror/i.test(raw)) {
    return new AppError(
      'Network',
      "Couldn't reach the Stellar network. Check your connection.",
      raw,
    )
  }
  return new AppError('ContractCallFailed', 'Contract call failed.', raw)
}
