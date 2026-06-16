import { describe, expect, it } from 'vitest'
import { shortenAddress, timeAgo } from './format'

describe('shortenAddress', () => {
  it('returns empty string for empty input', () => {
    expect(shortenAddress('')).toBe('')
  })

  it('returns the original when shorter than head+tail+1', () => {
    expect(shortenAddress('GAB123', 6, 4)).toBe('GAB123')
  })

  it('shortens a full Stellar G-address with default head/tail', () => {
    const addr = 'GDAPFAXURCVCRYQWKZU7T7QO77XWBCD4R5IRF2XXBXW6E6S644EHVXAH'
    expect(shortenAddress(addr)).toBe('GDAPFA…VXAH')
  })

  it('honors custom head/tail lengths', () => {
    const addr = 'GDAPFAXURCVCRYQWKZU7T7QO77XWBCD4R5IRF2XXBXW6E6S644EHVXAH'
    expect(shortenAddress(addr, 4, 6)).toBe('GDAP…EHVXAH')
  })

  it('shortens a Soroban C-address (contract id)', () => {
    const id = 'CCDP6BB4HIBIURTCINPUGEHC2WXVRWSMWCVSEO725CV65AGKNSS6SLEX'
    expect(shortenAddress(id, 8, 4)).toBe('CCDP6BB4…SLEX')
  })
})

describe('timeAgo', () => {
  const now = 1_700_000_000

  it('renders seconds when under a minute', () => {
    expect(timeAgo(now - 30, now)).toBe('30s ago')
  })

  it('renders minutes between 1 minute and 1 hour', () => {
    expect(timeAgo(now - 60, now)).toBe('1m ago')
    expect(timeAgo(now - 3599, now)).toBe('59m ago')
  })

  it('renders hours between 1 hour and 1 day', () => {
    expect(timeAgo(now - 3600, now)).toBe('1h ago')
    expect(timeAgo(now - 86399, now)).toBe('23h ago')
  })

  it('renders days from 1 day onwards', () => {
    expect(timeAgo(now - 86400, now)).toBe('1d ago')
    expect(timeAgo(now - 86400 * 30, now)).toBe('30d ago')
  })

  it('clamps negative differences (clock skew) to 0s ago', () => {
    expect(timeAgo(now + 10, now)).toBe('0s ago')
  })
})
