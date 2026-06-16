import { describe, expect, it } from 'vitest'
import { AppError, classifyError } from './errors'

describe('classifyError', () => {
  it('passes through an existing AppError unchanged', () => {
    const original = new AppError('UserRejected', 'declined')
    const out = classifyError(original)
    expect(out).toBe(original)
  })

  it('classifies a user-rejection error', () => {
    const e = new Error('Request was rejected by user')
    expect(classifyError(e).kind).toBe('UserRejected')
  })

  it('classifies an insufficient-balance error', () => {
    expect(classifyError(new Error('insufficient funds for fee')).kind).toBe(
      'InsufficientBalance',
    )
    expect(classifyError(new Error('tx_insufficient_balance')).kind).toBe(
      'InsufficientBalance',
    )
  })

  it('classifies an unfunded-account error', () => {
    expect(classifyError(new Error('Account not found')).kind).toBe(
      'AccountNotFunded',
    )
    expect(classifyError(new Error('Response status: 404')).kind).toBe(
      'AccountNotFunded',
    )
  })

  it('classifies a network/RPC error', () => {
    expect(classifyError(new Error('Failed to fetch')).kind).toBe('Network')
  })

  it('classifies a not-installed wallet error', () => {
    expect(
      classifyError(new Error('Freighter is not installed in this browser')).kind,
    ).toBe('WalletNotInstalled')
  })

  it('falls back to ContractCallFailed for unknown errors', () => {
    expect(classifyError(new Error('mystery xdr decoding glitch')).kind).toBe(
      'ContractCallFailed',
    )
  })

  it('preserves the raw message in details for debugging', () => {
    const out = classifyError(new Error('boom'))
    expect(out.details).toBe('boom')
  })
})
