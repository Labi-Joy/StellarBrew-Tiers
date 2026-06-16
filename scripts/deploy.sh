#!/usr/bin/env bash
# StellarBrew Tiers — testnet deployment workflow.
#
# Usage:
#   scripts/deploy.sh [--source IDENTITY] [--network testnet]
#
# What it does:
#   1. Builds both contracts to WASM.
#   2. Deploys BadgeBook and CheerVault to the chosen network.
#   3. Initializes BadgeBook (admin = CheerVault address).
#   4. Initializes CheerVault (badge_book = BadgeBook address).
#   5. Prints a `.env`-shaped block ready to paste into the frontend.
#
# Requirements:
#   - stellar-cli installed and `wasm32v1-none` target installed.
#   - The given identity (default: stellarbrew-deployer) exists and is funded.

set -euo pipefail

SOURCE="stellarbrew-deployer"
NETWORK="testnet"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --source) SOURCE="$2"; shift 2 ;;
    --network) NETWORK="$2"; shift 2 ;;
    -h|--help)
      grep '^# ' "$0" | sed 's/^# //'
      exit 0
      ;;
    *)
      echo "Unknown arg: $1" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

bold()  { printf '\033[1m%s\033[0m\n' "$*"; }
info()  { printf '  %s\n' "$*"; }
ok()    { printf '  \033[32m✓\033[0m %s\n' "$*"; }
fail()  { printf '  \033[31m✗\033[0m %s\n' "$*" >&2; exit 1; }

bold "▸ Verifying prerequisites"
command -v stellar >/dev/null || fail "stellar-cli is not installed. See https://developers.stellar.org/docs/tools/cli"
stellar keys address "$SOURCE" >/dev/null 2>&1 || fail "identity '$SOURCE' not found. Try: stellar keys generate $SOURCE --network $NETWORK --fund"
ok "stellar-cli found"
ok "identity '$SOURCE' resolves to $(stellar keys address "$SOURCE")"

bold "▸ Building contracts"
stellar contract build
ok "WASM artifacts in target/wasm32v1-none/release/"

bold "▸ Deploying BadgeBook"
BADGE_BOOK_ID=$(
  stellar contract deploy \
    --wasm target/wasm32v1-none/release/badge_book.wasm \
    --source "$SOURCE" \
    --network "$NETWORK" \
    | tail -1
)
ok "BadgeBook → $BADGE_BOOK_ID"

bold "▸ Deploying CheerVault"
CHEER_VAULT_ID=$(
  stellar contract deploy \
    --wasm target/wasm32v1-none/release/cheer_vault.wasm \
    --source "$SOURCE" \
    --network "$NETWORK" \
    | tail -1
)
ok "CheerVault → $CHEER_VAULT_ID"

bold "▸ Initializing BadgeBook (admin = CheerVault)"
stellar contract invoke \
  --id "$BADGE_BOOK_ID" \
  --source "$SOURCE" \
  --network "$NETWORK" \
  --send=yes \
  -- init --admin "$CHEER_VAULT_ID" > /dev/null
ok "BadgeBook initialized"

bold "▸ Initializing CheerVault (badge_book = BadgeBook)"
stellar contract invoke \
  --id "$CHEER_VAULT_ID" \
  --source "$SOURCE" \
  --network "$NETWORK" \
  --send=yes \
  -- init --badge_book "$BADGE_BOOK_ID" > /dev/null
ok "CheerVault initialized"

bold "▸ All done. Paste this into your frontend .env"
cat <<EOF

VITE_CHEER_VAULT_ID=$CHEER_VAULT_ID
VITE_BADGE_BOOK_ID=$BADGE_BOOK_ID
VITE_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org

EOF
