import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchEventsSince,
  getLatestLedger,
  readBadgesFor,
  readCheersBy,
  readLeaderboard,
  readRecentCheers,
  readTotalHolders,
  type BadgeEvent,
  type CheerEvent,
  type CheerEntry,
  type LeaderboardEntry,
} from '../lib/contracts'

const POLL_INTERVAL_MS = 5000

export interface DisplayCheer extends CheerEntry {
  txHash?: string
  isNew?: boolean
  pending?: boolean
}

export interface TiersStreamState {
  cheers: DisplayCheer[]
  leaderboard: LeaderboardEntry[]
  badges: number[] // viewer's badges (tier ids)
  viewerCheerCount: number
  holderCounts: Record<number, number> // tier → count
  loading: boolean
  liveStatus: 'idle' | 'live' | 'error'
}

const INITIAL: TiersStreamState = {
  cheers: [],
  leaderboard: [],
  badges: [],
  viewerCheerCount: 0,
  holderCounts: { 1: 0, 2: 0, 3: 0 },
  loading: true,
  liveStatus: 'idle',
}

/**
 * One hook that owns the full live picture: recent cheers, leaderboard,
 * viewer's badge collection, viewer's cheer count, and per-tier holder counts.
 * Uses a single shared ledger cursor + getEvents poll so we don't hammer the
 * RPC with separate intervals per data slice.
 */
export function useTiersStream(viewerAddress: string | null) {
  const [state, setState] = useState<TiersStreamState>(INITIAL)
  const cursorRef = useRef(0)
  const seenTxRef = useRef<Set<string>>(new Set())

  const refreshViewerSlice = useCallback(async (addr: string) => {
    try {
      const [badges, count] = await Promise.all([
        readBadgesFor(addr),
        readCheersBy(addr),
      ])
      setState((s) => ({ ...s, badges, viewerCheerCount: count }))
    } catch {
      // non-fatal — the next event tick will re-attempt
    }
  }, [])

  const bootstrap = useCallback(async () => {
    try {
      const [stored, board, ledger, h1, h2, h3] = await Promise.all([
        readRecentCheers(),
        readLeaderboard(),
        getLatestLedger(),
        readTotalHolders(1),
        readTotalHolders(2),
        readTotalHolders(3),
      ])
      cursorRef.current = ledger
      setState((s) => ({
        ...s,
        cheers: stored.map((c) => ({ ...c, pending: false })).reverse(),
        leaderboard: [...board].sort((a, b) => b.count - a.count),
        holderCounts: { 1: h1, 2: h2, 3: h3 },
        loading: false,
        liveStatus: 'live',
      }))
      if (viewerAddress) {
        await refreshViewerSlice(viewerAddress)
      }
    } catch {
      setState((s) => ({ ...s, loading: false, liveStatus: 'error' }))
    }
  }, [refreshViewerSlice, viewerAddress])

  useEffect(() => {
    bootstrap()
    const id = setInterval(async () => {
      const since = cursorRef.current
      if (since === 0) return
      try {
        const { cheers, badges, latestLedger } = await fetchEventsSince(since + 1)
        cursorRef.current = latestLedger

        const freshCheers = cheers.filter((e) => !seenTxRef.current.has(`c:${e.txHash}`))
        freshCheers.forEach((e) => seenTxRef.current.add(`c:${e.txHash}`))

        const freshBadges = badges.filter((e) => !seenTxRef.current.has(`b:${e.txHash}:${e.tier}`))
        freshBadges.forEach((e) =>
          seenTxRef.current.add(`b:${e.txHash}:${e.tier}`),
        )

        if (freshCheers.length === 0 && freshBadges.length === 0) {
          setState((s) =>
            s.liveStatus === 'error' ? { ...s, liveStatus: 'live' } : s,
          )
          return
        }

        setState((s) => integrateEvents(s, freshCheers, freshBadges, viewerAddress))

        if (viewerAddress && freshBadges.some((b) => b.user === viewerAddress)) {
          await refreshViewerSlice(viewerAddress)
        }
      } catch {
        setState((s) => ({ ...s, liveStatus: 'error' }))
      }
    }, POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [bootstrap, refreshViewerSlice, viewerAddress])

  const optimisticAdd = useCallback((sender: string, message: string) => {
    const optimistic: DisplayCheer = {
      sender,
      message,
      timestamp: Math.floor(Date.now() / 1000),
      isNew: true,
      pending: true,
    }
    setState((s) => ({ ...s, cheers: [optimistic, ...s.cheers] }))
  }, [])

  const revertOptimistic = useCallback((sender: string, message: string) => {
    setState((s) => ({
      ...s,
      cheers: s.cheers.filter(
        (c) => !(c.sender === sender && c.message === message && c.pending),
      ),
    }))
  }, [])

  return {
    ...state,
    optimisticAdd,
    revertOptimistic,
  }
}

function integrateEvents(
  s: TiersStreamState,
  cheers: CheerEvent[],
  badges: BadgeEvent[],
  viewerAddress: string | null,
): TiersStreamState {
  // 1. Integrate new cheers: swap optimistic placeholders in place, or prepend.
  const ordered = cheers.slice().sort((a, b) => a.timestamp - b.timestamp)
  let nextCheers = [...s.cheers]
  let nextBoard = [...s.leaderboard]

  for (const e of ordered) {
    const confirmed: DisplayCheer = {
      sender: e.sender,
      message: e.message,
      timestamp: e.timestamp,
      txHash: e.txHash,
      isNew: true,
      pending: false,
    }
    const placeholderIdx = nextCheers.findIndex(
      (c) => c.pending && c.sender === e.sender && c.message === e.message,
    )
    if (placeholderIdx !== -1) {
      nextCheers[placeholderIdx] = confirmed
    } else {
      nextCheers = [confirmed, ...nextCheers]
    }
    // Update leaderboard
    const entryIdx = nextBoard.findIndex((b) => b.sender === e.sender)
    if (entryIdx === -1) {
      nextBoard = [...nextBoard, { sender: e.sender, count: e.count }]
    } else {
      nextBoard = nextBoard.map((b, i) =>
        i === entryIdx ? { ...b, count: e.count } : b,
      )
    }
  }
  nextBoard.sort((a, b) => b.count - a.count)

  // 2. Integrate new badges: bump per-tier holder counts and viewer collection.
  let nextHolderCounts = { ...s.holderCounts }
  let nextViewerBadges = s.badges
  for (const b of badges) {
    nextHolderCounts = {
      ...nextHolderCounts,
      [b.tier]: (nextHolderCounts[b.tier] ?? 0) + 1,
    }
    if (viewerAddress && b.user === viewerAddress && !nextViewerBadges.includes(b.tier)) {
      nextViewerBadges = [...nextViewerBadges, b.tier].sort()
    }
  }

  return {
    ...s,
    cheers: nextCheers,
    leaderboard: nextBoard,
    holderCounts: nextHolderCounts,
    badges: nextViewerBadges,
    viewerCheerCount: cheers.reduce(
      (acc, c) => (c.sender === viewerAddress ? c.count : acc),
      s.viewerCheerCount,
    ),
    liveStatus: 'live',
  }
}
