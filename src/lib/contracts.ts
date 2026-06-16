import {
  Account,
  BASE_FEE,
  Contract,
  Keypair,
  nativeToScVal,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from '@stellar/stellar-sdk'
import {
  BADGE_BOOK_ID,
  CHEER_VAULT_ID,
  NETWORK_PASSPHRASE,
  RPC_URL,
  STELLAR_EXPERT_TX,
} from './config'
import { getKit } from './wallets'
import { classifyError } from './errors'

export const server = new rpc.Server(RPC_URL, { allowHttp: false })

// Deterministic, valid Stellar G-address for simulation source accounts.
const NULL_SOURCE_PUBKEY = Keypair.fromRawEd25519Seed(
  new Uint8Array(32) as unknown as Buffer,
).publicKey()

export interface CheerEntry {
  sender: string
  message: string
  timestamp: number
}

export interface LeaderboardEntry {
  sender: string
  count: number
}

export interface CheerEvent {
  txHash: string
  ledger: number
  sender: string
  message: string
  timestamp: number
  count: number
}

export interface BadgeEvent {
  txHash: string
  ledger: number
  user: string
  tier: number
}

// ────────────────────────────────────────────────────────────
//  CheerVault — reads
// ────────────────────────────────────────────────────────────

export async function readRecentCheers(): Promise<CheerEntry[]> {
  const raw: { sender: string; message: string; timestamp: bigint }[] =
    await readContract(CHEER_VAULT_ID, 'recent_cheers', [])
  return raw.map((c) => ({
    sender: c.sender,
    message: c.message,
    timestamp: Number(c.timestamp),
  }))
}

export async function readCheersBy(user: string): Promise<number> {
  const v: number = await readContract(CHEER_VAULT_ID, 'cheers_by', [
    nativeToScVal(user, { type: 'address' }),
  ])
  return Number(v)
}

export async function readLeaderboard(): Promise<LeaderboardEntry[]> {
  const raw: { sender: string; count: number }[] = await readContract(
    CHEER_VAULT_ID,
    'leaderboard',
    [],
  )
  return raw.map((r) => ({ sender: r.sender, count: Number(r.count) }))
}

// ────────────────────────────────────────────────────────────
//  BadgeBook — reads
// ────────────────────────────────────────────────────────────

export async function readBadgesFor(user: string): Promise<number[]> {
  const raw: number[] = await readContract(BADGE_BOOK_ID, 'get_badges', [
    nativeToScVal(user, { type: 'address' }),
  ])
  return raw.map(Number)
}

export async function readTotalHolders(tier: number): Promise<number> {
  const v: number = await readContract(BADGE_BOOK_ID, 'total_holders', [
    nativeToScVal(tier, { type: 'u32' }),
  ])
  return Number(v)
}

// ────────────────────────────────────────────────────────────
//  CheerVault — write (cheer)
// ────────────────────────────────────────────────────────────

export interface SendCheerResult {
  hash: string
  explorerUrl: string
}

export async function sendCheer(
  senderPubkey: string,
  message: string,
): Promise<SendCheerResult> {
  try {
    const account = await server.getAccount(senderPubkey)

    const op = new Contract(CHEER_VAULT_ID).call(
      'cheer',
      nativeToScVal(senderPubkey, { type: 'address' }),
      nativeToScVal(message, { type: 'string' }),
    )

    let tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(op)
      .setTimeout(120)
      .build()

    const sim = await server.simulateTransaction(tx)
    if (rpc.Api.isSimulationError(sim)) {
      throw new Error(sim.error)
    }
    tx = rpc.assembleTransaction(tx, sim).build()

    const { signedTxXdr } = await getKit().signTransaction(tx.toXDR(), {
      networkPassphrase: NETWORK_PASSPHRASE,
      address: senderPubkey,
    })

    const signed = TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE)
    const sent = await server.sendTransaction(signed)

    if (sent.status === 'ERROR') {
      throw new Error(`sendTransaction ERROR: ${safeStringifyError(sent.errorResult)}`)
    }

    return {
      hash: sent.hash,
      explorerUrl: `${STELLAR_EXPERT_TX}/${sent.hash}`,
    }
  } catch (e) {
    throw classifyError(e)
  }
}

// ────────────────────────────────────────────────────────────
//  Events (from both contracts, separately filtered)
// ────────────────────────────────────────────────────────────

export async function getLatestLedger(): Promise<number> {
  const res = await server.getLatestLedger()
  return res.sequence
}

export async function fetchEventsSince(startLedger: number): Promise<{
  cheers: CheerEvent[]
  badges: BadgeEvent[]
  latestLedger: number
}> {
  const safeStart = Math.max(startLedger, 1)
  try {
    const res = await server.getEvents({
      startLedger: safeStart,
      filters: [
        // CheerVault: 'cheered' events
        {
          type: 'contract',
          contractIds: [CHEER_VAULT_ID],
          topics: [[xdr.ScVal.scvSymbol('cheered').toXDR('base64'), '*']],
        },
        // BadgeBook: 'badge' events
        {
          type: 'contract',
          contractIds: [BADGE_BOOK_ID],
          topics: [
            [xdr.ScVal.scvSymbol('badge').toXDR('base64'), '*', '*'],
          ],
        },
      ],
      limit: 100,
    })

    const cheers: CheerEvent[] = []
    const badges: BadgeEvent[] = []
    for (const e of res.events) {
      const parsed = parseEvent(e)
      if (parsed?.kind === 'cheer') cheers.push(parsed.event)
      else if (parsed?.kind === 'badge') badges.push(parsed.event)
    }

    return { cheers, badges, latestLedger: res.latestLedger }
  } catch (e) {
    throw classifyError(e)
  }
}

type ParsedEvent =
  | { kind: 'cheer'; event: CheerEvent }
  | { kind: 'badge'; event: BadgeEvent }
  | null

function parseEvent(e: rpc.Api.EventResponse): ParsedEvent {
  try {
    const topics = e.topic.map((t) => scValToNative(t))
    const first = String(topics[0] ?? '')
    if (first === 'cheered') {
      const value = scValToNative(e.value) as [string, bigint, number]
      return {
        kind: 'cheer',
        event: {
          txHash: e.txHash,
          ledger: e.ledger,
          sender: String(topics[1] ?? ''),
          message: String(value[0]),
          timestamp: Number(value[1]),
          count: Number(value[2]),
        },
      }
    }
    if (first === 'badge') {
      const count = Number(scValToNative(e.value))
      return {
        kind: 'badge',
        event: {
          txHash: e.txHash,
          ledger: e.ledger,
          user: String(topics[1] ?? ''),
          tier: Number(topics[2] ?? 0),
          ...(count ? {} : {}),
        },
      }
    }
    return null
  } catch {
    return null
  }
}

// ────────────────────────────────────────────────────────────
//  Internal: generic read via simulation
// ────────────────────────────────────────────────────────────

async function readContract<T = unknown>(
  contractId: string,
  method: string,
  args: xdr.ScVal[],
): Promise<T> {
  try {
    const tempAccount = new Account(NULL_SOURCE_PUBKEY, '0')
    const tx = new TransactionBuilder(tempAccount, {
      fee: BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(new Contract(contractId).call(method, ...args))
      .setTimeout(30)
      .build()
    const sim = await server.simulateTransaction(tx)
    if (rpc.Api.isSimulationError(sim)) {
      throw new Error(sim.error)
    }
    const retval = sim.result?.retval
    if (!retval) return undefined as T
    return scValToNative(retval) as T
  } catch (e) {
    throw classifyError(e)
  }
}

function safeStringifyError(errorResult: unknown): string {
  if (!errorResult) return 'no errorResult'
  try {
    const er = errorResult as { result?: () => { switch: () => { name: string } } }
    return er.result?.().switch().name ?? 'unknown'
  } catch {
    try {
      return JSON.stringify(errorResult)
    } catch {
      return String(errorResult)
    }
  }
}
