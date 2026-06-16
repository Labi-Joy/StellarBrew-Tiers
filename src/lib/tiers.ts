import { TIERS, type TierId } from './config'

export interface TierProgress {
  currentTierId: TierId | 0
  currentTierName: string
  cheers: number
  nextTier: { id: TierId; name: string; threshold: number } | null
  cheersToNext: number
  progressPercent: number
}

/** Pure function — easily unit-testable. */
export function calculateTierProgress(cheerCount: number): TierProgress {
  let currentTierId: TierId | 0 = 0
  let currentTierName = 'Bean' // pre-tier
  let nextTier: TierProgress['nextTier'] = null

  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (cheerCount >= TIERS[i].threshold) {
      currentTierId = TIERS[i].id
      currentTierName = TIERS[i].name
      nextTier = TIERS[i + 1]
        ? { id: TIERS[i + 1].id, name: TIERS[i + 1].name, threshold: TIERS[i + 1].threshold }
        : null
      break
    }
  }
  if (currentTierId === 0) {
    nextTier = { id: TIERS[0].id, name: TIERS[0].name, threshold: TIERS[0].threshold }
  }

  const cheersToNext = nextTier ? Math.max(0, nextTier.threshold - cheerCount) : 0
  const progressPercent = nextTier
    ? Math.min(100, Math.round((cheerCount / nextTier.threshold) * 100))
    : 100

  return {
    currentTierId,
    currentTierName,
    cheers: cheerCount,
    nextTier,
    cheersToNext,
    progressPercent,
  }
}

export function tierMeta(tierId: TierId) {
  return TIERS.find((t) => t.id === tierId)!
}
