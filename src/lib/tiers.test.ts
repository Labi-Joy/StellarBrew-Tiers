import { describe, expect, it } from 'vitest'
import { calculateTierProgress } from './tiers'

describe('calculateTierProgress', () => {
  it('returns no tier and points at Espresso for 0 cheers', () => {
    const p = calculateTierProgress(0)
    expect(p.currentTierId).toBe(0)
    expect(p.currentTierName).toBe('Bean')
    expect(p.nextTier?.name).toBe('Espresso')
    expect(p.nextTier?.threshold).toBe(1)
    expect(p.cheersToNext).toBe(1)
    expect(p.progressPercent).toBe(0)
  })

  it('sets Espresso at 1 cheer and points at Latte next', () => {
    const p = calculateTierProgress(1)
    expect(p.currentTierId).toBe(1)
    expect(p.currentTierName).toBe('Espresso')
    expect(p.nextTier?.name).toBe('Latte')
    expect(p.nextTier?.threshold).toBe(5)
    expect(p.cheersToNext).toBe(4)
  })

  it('keeps Espresso between 1 and 4 cheers and tracks progress to Latte', () => {
    const p = calculateTierProgress(3)
    expect(p.currentTierName).toBe('Espresso')
    expect(p.nextTier?.name).toBe('Latte')
    expect(p.cheersToNext).toBe(2)
    // 3 / 5 = 60%
    expect(p.progressPercent).toBe(60)
  })

  it('sets Latte at 5 cheers and points at Bottomless next', () => {
    const p = calculateTierProgress(5)
    expect(p.currentTierName).toBe('Latte')
    expect(p.nextTier?.name).toBe('Bottomless')
    expect(p.cheersToNext).toBe(10)
  })

  it('sets Bottomless at 15+ cheers with no next tier', () => {
    const p = calculateTierProgress(15)
    expect(p.currentTierName).toBe('Bottomless')
    expect(p.nextTier).toBeNull()
    expect(p.progressPercent).toBe(100)
  })

  it('keeps Bottomless and clamps progress at 100 well past the threshold', () => {
    const p = calculateTierProgress(100)
    expect(p.currentTierName).toBe('Bottomless')
    expect(p.nextTier).toBeNull()
    expect(p.progressPercent).toBe(100)
  })
})
