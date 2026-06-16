# StellarBrew Tiers 🎖️☕

> Earn tier badges by cheering on Stellar testnet. A two-contract Soroban loyalty system with multi-wallet support, real-time event streaming, and mobile-first UI.

[![CI](https://github.com/Labi-Joy/StellarBrew-Tiers/actions/workflows/ci.yml/badge.svg)](https://github.com/Labi-Joy/StellarBrew-Tiers/actions/workflows/ci.yml)

This is my **Level 3 — Orange Belt** submission for the **Stellar Journey to Mastery** class. It extends the L1 tip jar and L2 cheer wall with two cooperating Soroban contracts, **inter-contract communication**, GitHub Actions CI, unit tests on both sides, a deployment script, and a mobile-first React frontend.

---

## ✨ What it does

Anyone connects any Stellar wallet, leaves a short cheer message, and watches it land on-chain in real time. Each cheer is a Soroban contract call against **CheerVault**. When a user crosses a cheer-count threshold (1, 5, or 15), CheerVault makes a **cross-contract call** to **BadgeBook** which grants the matching tier badge:

- ☕ **Espresso** — 1 cheer
- 🥛 **Latte** — 5 cheers
- 🌀 **Bottomless** — 15 cheers

The frontend streams events from both contracts and updates the wall, leaderboard, and badge collection live — no page refresh, no backend.

---

## 🚀 Live demo

**[stellar-brew-tiers.vercel.app](https://stellar-brew-tiers.vercel.app/)** *(URL goes here once Vercel deploy is live)*

**Demo video** *(1–2 minutes)*: *(YouTube/Loom URL goes here after recording)*

---

## 🏗️ Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                          Browser (React)                           │
│                                                                    │
│  StellarWalletsKit  ─►  Freighter / xBull / Albedo / LOBSTR / Hana │
│         │                                                          │
│         ▼                                                          │
│   useTiersStream  ◄─────  Soroban RPC (getEvents poll, 5s)        │
│   (cheers, leaderboard, badges, holder counts, viewer count)       │
└────────────────────────────────────────────────────────────────────┘
                                │
                                │ contract calls + reads
                                ▼
┌─────────────────────────┐                ┌──────────────────────────┐
│  CheerVault             │ ── grant_badge ►  BadgeBook              │
│  (main entry)           │  (cross-contract │  (admin-only registry) │
│                         │   call when user │                        │
│  • cheer(msg)           │   crosses a tier │  • init(admin)         │
│  • cheers_by(user)      │   threshold)     │  • grant_badge(u, t)   │
│  • leaderboard()        │                  │  • get_badges(u)       │
│  • recent_cheers()      │                  │  • total_holders(t)    │
│  • emits 'cheered'      │                  │  • emits 'badge'       │
│  • emits 'tierup'       │                  │                        │
└─────────────────────────┘                  └────────────────────────┘
```

**Key design choices:**

- **CheerVault is BadgeBook's admin.** BadgeBook's `init(admin)` is called once with CheerVault's contract address. From then on, only CheerVault can grant badges. Soroban's contract-authorization model means CheerVault doesn't need a signed admin key — its identity as the calling contract IS the authorization.
- **Idempotent grants.** BadgeBook's `grant_badge` is a no-op for tiers a user already has. So edge cases like re-deployment or accidental double-promotion can't double-count holders.
- **Capped feed.** CheerVault keeps the most recent 100 cheers in storage; older ones are dropped. Total cheer counts persist forever in per-user keys.

---

## 📜 Deployed contracts (testnet)

| Contract | Address | Stellar Expert |
|---|---|---|
| **CheerVault** | `CCDP6BB4HIBIURTCINPUGEHC2WXVRWSMWCVSEO725CV65AGKNSS6SLEX` | [view ↗](https://stellar.expert/explorer/testnet/contract/CCDP6BB4HIBIURTCINPUGEHC2WXVRWSMWCVSEO725CV65AGKNSS6SLEX) |
| **BadgeBook** | `CAL55UO2QFLULJGTC7II74QB6QDI3TETSC6574WEELQNK7XS55HEL4JL` | [view ↗](https://stellar.expert/explorer/testnet/contract/CAL55UO2QFLULJGTC7II74QB6QDI3TETSC6574WEELQNK7XS55HEL4JL) |

### Verifiable contract-call tx

A first `cheer()` call by the deployer that triggered the full chain (cheered event → cross-contract call → BadgeBook.grant_badge → badge event → tierup event):

`733ec6521f6918afbd22b6cca76220daeca86f88d91e678a752c6dab74110c12`

[View on Stellar Expert ↗](https://stellar.expert/explorer/testnet/tx/733ec6521f6918afbd22b6cca76220daeca86f88d91e678a752c6dab74110c12)

---

## ✅ Tests

| Suite | What it covers | How to run |
|---|---|---|
| **Contract tests** (Rust) | 13 unit tests across both contracts. BadgeBook (5): admin init/re-init, grant + holder count, idempotent re-grant, invalid tier, multi-tier accumulation. CheerVault (8): init, cheer + count, length validation, Espresso/Latte/Bottomless promotions verified via the real BadgeBook contract's state, leaderboard. | `cargo test --workspace` |
| **Frontend tests** (Vitest) | 24 unit tests across 3 files. `tiers.test.ts` (6): tier-boundary math + progress. `format.test.ts` (10): address shortening + relative time. `errors.test.ts` (8): AppError classifier across every named kind. | `npm test` |

---

## 🛡️ Error handling

Every wallet, RPC, or contract error is classified through `src/lib/errors.ts` into one of these named kinds and surfaces as a friendly banner with an expandable "technical details" disclosure:

| Kind | Surfaces when… |
|---|---|
| `WalletNotInstalled` | Selected wallet extension isn't installed |
| `UserRejected` | User declined the signature in the wallet |
| `InsufficientBalance` | Source account can't cover the tx fee |
| `WrongNetwork` | Wallet is on mainnet/futurenet, not testnet |
| `AccountNotFunded` | Wallet has never been funded on testnet |
| `ContractCallFailed` | Any other contract-side failure |
| `Network` | RPC unreachable / fetch failure |
| `NotConfigured` | Missing/invalid env contract IDs |

A top-level `ErrorBoundary` also catches React render errors and gives the user a "Try again" path instead of a blank screen.

---

## 🔄 Real-time event streaming

`useTiersStream` is the one source of truth for the live picture: recent cheers, leaderboard, viewer's badges, viewer's cheer count, and per-tier holder counts. It uses a **single shared ledger cursor** and a single `getEvents` poll (5s) with two filters — one for the `cheered` topic on CheerVault, one for the `badge` topic on BadgeBook. New events are deduped by tx hash and integrated into state without a refresh.

When a new cheer arrives that matches the viewer's pending optimistic placeholder (same sender + message), the placeholder is swapped in place for the confirmed version with its tx hash and a slide-in animation.

---

## 📈 Transaction status

Each `cheer()` call walks through visible phases:

1. **simulating** — building + simulating against Soroban RPC
2. **signing** — waiting on wallet signature
3. **submitted** — tx hash + Stellar Expert link shown immediately
4. **success** ✅ — the event poller picks up the confirmation (5-10s), flips the badge UI to reflect any tier unlock
5. **failed** ⚠️ — classified error banner

---

## 📱 Mobile-first

The layout is built mobile-first with Tailwind breakpoints. On phones, the tier progress, badge shelf, leaderboard, and cheer wall stack vertically with phone-friendly font sizes and tap targets. On `sm:` and up, they reflow into two columns. Loading skeletons (shimmer animation) replace `Loading…` text everywhere.

---

## 🛠️ Tech stack

| Layer | Tech |
|---|---|
| Contracts | Rust + **soroban-sdk 22** |
| Build/deploy | **stellar-cli 26** + `scripts/deploy.sh` |
| Frontend | **Vite + React 18 + TypeScript + TailwindCSS** |
| Wallets | **`@creit.tech/stellar-wallets-kit`** (multi-wallet modal) |
| RPC | **`@stellar/stellar-sdk` 16** — `rpc.Server` against `soroban-testnet.stellar.org` |
| Real-time | RPC `getEvents` polling with a ledger cursor |
| Frontend tests | **Vitest 2** + `@testing-library/jest-dom` |
| CI/CD | **GitHub Actions** (Rust + Node parallel jobs) |
| Hosting | **Vercel** |

---

## 🏃 Run it locally

### Prereqs

- **Node.js ≥ 20**
- **Rust** + the wasm Soroban build target (only if you'll redeploy contracts)
- **stellar-cli ≥ 22**
- A funded testnet identity in stellar-cli (one-time: `stellar keys generate <name> --network testnet --fund`)
- Any supported Stellar wallet extension on Stellar **testnet**

### 1. Clone & install

```bash
git clone https://github.com/Labi-Joy/StellarBrew-Tiers.git
cd StellarBrew-Tiers
npm install
```

### 2. Configure env

```bash
cp .env.example .env
```

The defaults already point at the deployed testnet contracts. If you want to deploy your own pair (see below), update `VITE_CHEER_VAULT_ID` and `VITE_BADGE_BOOK_ID`.

### 3. Run the dev server

```bash
npm run dev
```

Open the printed URL (typically `http://localhost:5173`).

### 4. Run the tests

```bash
# Frontend
npm test

# Contracts
cargo test --workspace
```

### 5. Build for production

```bash
npm run build
npm run preview
```

### 6. (Optional) Deploy a fresh contract pair

```bash
scripts/deploy.sh --source stellarbrew-deployer --network testnet
```

The script builds both contracts, deploys BadgeBook, deploys CheerVault, initializes BadgeBook (admin = CheerVault), initializes CheerVault (badge_book = BadgeBook), and prints a `.env`-shaped block ready to paste.

---

## 📸 Screenshots

| Mobile responsive UI | CI/CD pipeline | Test output |
|---|---|---|
| ![mobile](docs/mobile-ui.png) | ![ci](docs/ci-pipeline.png) | ![tests](docs/test-output.png) |

---

## 🗂️ Project structure

```
.
├── .github/workflows/ci.yml          GitHub Actions: cargo test + npm test + build
├── Cargo.toml                        Rust workspace (badge_book + cheer_vault)
├── contracts/
│   ├── badge_book/                   Admin-gated tier registry
│   │   └── src/
│   │       ├── lib.rs                init, grant_badge, get_badges, total_holders
│   │       └── test.rs               5 unit tests
│   └── cheer_vault/                  Main entry — calls BadgeBook on tier crossings
│       └── src/
│           ├── lib.rs                cheer, leaderboard, recent_cheers, cheers_by
│           └── test.rs               8 unit tests (using real BadgeBook)
├── scripts/deploy.sh                 One-shot testnet deployment workflow
├── src/                              Frontend
│   ├── App.tsx                       Composes hooks + components
│   ├── main.tsx                      ErrorBoundary + StrictMode
│   ├── index.css                     Tailwind + custom utilities (incl. skeletons)
│   ├── lib/
│   │   ├── config.ts                 Env-driven contract IDs + tier table
│   │   ├── wallets.ts                StellarWalletsKit singleton
│   │   ├── contracts.ts              Two-contract read/write + getEvents
│   │   ├── errors.ts                 AppError + classifyError() (8 kinds)
│   │   ├── tiers.ts                  Pure calculateTierProgress() (tested)
│   │   ├── format.ts                 Pure shortenAddress + timeAgo (tested)
│   │   ├── tiers.test.ts
│   │   ├── format.test.ts
│   │   └── errors.test.ts
│   ├── hooks/
│   │   ├── useWallet.ts              Multi-wallet connect/disconnect
│   │   └── useTiersStream.ts         One ledger cursor → all live data
│   └── components/
│       ├── ErrorBoundary.tsx
│       ├── Header.tsx
│       ├── WalletButton.tsx
│       ├── BadgeShelf.tsx
│       ├── TierProgress.tsx
│       ├── CheerForm.tsx
│       ├── CheerWall.tsx
│       ├── Leaderboard.tsx
│       ├── LiveStatus.tsx
│       ├── ErrorBanner.tsx
│       ├── TxStatus.tsx
│       └── ContractInfo.tsx
├── vite.config.ts                    Build config with node polyfills
├── vitest.config.ts                  Test config (split out to avoid type clash)
├── tailwind.config.js                Mobile-first design tokens
└── README.md
```

---

## License

MIT
