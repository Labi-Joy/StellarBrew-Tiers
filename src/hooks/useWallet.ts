import { useCallback, useEffect, useState } from 'react'
import {
  clearPersistedWallet,
  getKit,
  getPersistedWalletId,
  persistSelectedWallet,
} from '../lib/wallets'
import { AppError, classifyError } from '../lib/errors'

export interface WalletInfo {
  address: string | null
  walletId: string | null
  walletName: string | null
  isConnecting: boolean
  error: AppError | null
}

export function useWallet() {
  const [state, setState] = useState<WalletInfo>({
    address: null,
    walletId: null,
    walletName: null,
    isConnecting: false,
    error: null,
  })

  useEffect(() => {
    const persistedId = getPersistedWalletId()
    if (!persistedId) return
    let cancelled = false
    ;(async () => {
      try {
        const kit = getKit()
        kit.setWallet(persistedId)
        const { address } = await kit.getAddress()
        if (cancelled) return
        if (address) {
          setState((s) => ({
            ...s,
            address,
            walletId: persistedId,
            walletName: persistedId,
          }))
        }
      } catch {
        clearPersistedWallet()
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const connect = useCallback(async () => {
    setState((s) => ({ ...s, isConnecting: true, error: null }))
    try {
      const kit = getKit()
      await kit.openModal({
        onWalletSelected: async (option) => {
          try {
            kit.setWallet(option.id)
            persistSelectedWallet(option.id)
            const { address } = await kit.getAddress()
            setState({
              address,
              walletId: option.id,
              walletName: option.name,
              isConnecting: false,
              error: null,
            })
          } catch (e) {
            setState((s) => ({ ...s, isConnecting: false, error: classifyError(e) }))
          }
        },
        onClosed: () => {
          setState((s) => ({ ...s, isConnecting: false }))
        },
      })
    } catch (e) {
      setState((s) => ({ ...s, isConnecting: false, error: classifyError(e) }))
    }
  }, [])

  const disconnect = useCallback(() => {
    clearPersistedWallet()
    setState({
      address: null,
      walletId: null,
      walletName: null,
      isConnecting: false,
      error: null,
    })
  }, [])

  const clearError = useCallback(() => {
    setState((s) => ({ ...s, error: null }))
  }, [])

  return { ...state, connect, disconnect, clearError }
}
