/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CHEER_VAULT_ID: string
  readonly VITE_BADGE_BOOK_ID: string
  readonly VITE_SOROBAN_RPC_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
