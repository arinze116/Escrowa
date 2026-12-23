# SYSTEM.md — design decisions and numbers

Labels: **MEASURED** (data exists), **TARGET** (chosen goal), **GUESS** (unknown).

## Purpose and users

- What it does: holds a buyer's Stellar token payment in escrow until delivery
  is confirmed, a timeout expires, or an arbiter resolves a dispute.
- Users: social-commerce sellers, buyers, and a trusted arbiter during the
  Stellar Hacks: Full Orbit hackathon (testnet only).
- Users: `< 50` testnet users during judging — **GUESS**.

## Load and data (intake)

| Item | Value | Label | Source |
|---|---|---|---|
| Peak reads/s | 5 | GUESS | Hackathon demo traffic |
| Peak writes/s | 1 | GUESS | Hackathon demo traffic |
| p99 deal-page latency budget | 3 s | TARGET | PRD Section 9 |
| Requests in flight at peak (Little) | 5 × 0.3 = 1.5 | GUESS | 5 reads/s × 0.3 s |
| Data growth / month | ~1000 deals × <1 KB = <1 MB | GUESS | Demo-scale usage |
| RPO / RTO | On-chain ledger finality / no app database | TARGET | No custom backend |

## Consistency per data type

| Data | Class | Why |
|---|---|---|
| Deal status, balances, payouts, refunds | CONSISTENT | Money and permissions; enforced by the Soroban ledger |
| User deal index (`UserDeals`) | CONSISTENT | Written in the same invocation as the deal |

## Rules

- **R-AUTH-1:** every mutating entrypoint calls `require_auth()` on the acting
  address; wrong callers cannot satisfy the role check.
- **R-STATE-1:** only allowed state transitions succeed; terminal states
  (`Released`, `Refunded`, `Resolved`, `Cancelled`) are immutable.
- **R-FUNDS-1:** fee is `amount * fee_bps / 10_000` (floor) and is paid only
  when the seller is paid; refunds are full; contract balance returns to zero
  after every terminal settlement; no double release or double refund.
- **R-ARITH-1:** checked arithmetic; reject amounts whose fee multiplication
  would overflow at creation and again at payout.
- **R-TIME-1:** timeouts and refunds require `now > deadline`; disputes require
  `now <= deadline`; all timing uses `env.ledger().timestamp()`.
- **R-TTL-1:** instance and persistent entries extend TTL on every read/write;
  user index is capped at 200 entries per address.
- **R-ROLLBACK-1:** a function returning `EscrowError` must not persist partial
  storage or token changes.
- **R-SECRET-1:** no secret keys, seed phrases, or `.env` files in the repo;
  only public `G...` addresses are committed.

## Architecture

A single Soroban escrow contract owns deal state and escrowed token balances.
`Config` lives in instance storage; `Deal(id)` and `UserDeals(address)` live in
persistent storage. The contract calls a SEP-41 token contract for transfers
and uses check-effects-interactions so status is updated before external calls.
There is no custom backend; the Vite/React web app in `apps/web` reads Soroban
RPC through generated bindings and writes through the user's connected Stellar
wallet using Stellar Wallets Kit (lazy loaded). Deal state is always refetched
from the chain after a transaction.

## Known limits of this design

- The trusted arbiter is a centralization point.
- Arbitrary SEP-41 tokens carry token-contract risk.
- The per-address index is capped at 200 entries.
- Arbiter-timeout 50/50 split (PRD stretch C14) is not implemented.
- The Arbitrating dashboard tab scans `1..next_id` client-side; fine at
  testnet scale, but not an indexer.
- The web app ships 17 Stellar Wallets Kit modules. WalletConnect is disabled
  unless `VITE_WALLETCONNECT_PROJECT_ID` is set, so Varial-mobile signing is
  blocked on a Reown project ID; Trezor is omitted. Live signing is verified
  manually in a real browser (the headless VPS browser has no wallet
  extension).
- Transaction history in the Details panel depends on RPC event retention plus
  hashes stored in the browser's localStorage.
- Milestone 1 tests run locally against the SDK host; Milestone 2 adds
  four-path e2e against the deployed testnet contract
  (`docs/evidence/E2E_TESTNET.md`).

## Milestone 2 measurements (MEASURED)

| Item | Value | Source |
|---|---|---|
| Optimized WASM size | 15,192 bytes | `stellar contract build` output |
| WASM SHA-256 | `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce` | local `sha256sum` and `stellar contract info hash` |
| Contract unit tests | 17 passing | `cargo test --all-targets` |
| Testnet e2e assertions | 21/21 passing (4 paths) | `docs/evidence/E2E_TESTNET.md` |
| Init transaction fee | 2,342,487,140 stroops (~234.25 XLM) | Horizon `fee_charged` for the init tx |
| Contract balance after seeding | 150,000,000 stroops (15 XLM for 3 active deals) | native XLM SAC `balance` for the contract |

## Milestone 3 measurements (MEASURED, historical)

| Item | Value | Source |
|---|---|---|
| Web unit tests | 10 files, 85 tests passing | `pnpm --filter @escrowa/web test` |
| Bindings TypeScript check | `tsc --noEmit` and `tsc` build pass | `pnpm --filter @escrowa/bindings typecheck && build` |
| Web lint / typecheck | 0 errors, 0 warnings | `pnpm --filter @escrowa/web lint` / `typecheck` |
| Production build | Passes; `apps/web/dist` 1.5 MB on disk | `pnpm build` |
| Main JS bundle | 1,039.11 kB minified, 252.54 kB gzip | Vite build output |
| Main CSS bundle | 32.62 kB minified, 6.99 kB gzip | Vite build output |
| Seeded demo deals | 5 (IDs 6–10), contract holds 15 XLM | live `get_deal` reads |
| `next_id` after deal 10 | 11 | live `get_config` |
| Visual QA | 15 headless Chromium screenshots at 360/768/1280 px + dark | `docs/design-references/screenshots/m3/` |
| Disk free | 7.2 GB (97% used) | `df -h /` |


## Milestone 4 multi-wallet measurements (MEASURED)

| Item | Value | Source |
|---|---|---|
| Web unit tests | 10 files, 108 tests passing | `pnpm --filter @escrowa/web test` (2026-12-23) |
| Wallet SDK | `@creit.tech/stellar-wallets-kit` 2.8.0 | `apps/web/package.json` |
| Shipped wallet modules | 17 (15 default modules + HOT Wallet + Ledger); WalletConnect conditional | `src/lib/wallet.ts` |
| WalletConnect | Disabled unless `VITE_WALLETCONNECT_PROJECT_ID` is non-empty | `src/lib/wallet.ts` |
| Main JS bundle | 432.95 kB minified, 128.93 kB gzip | Vite build output |
| Lazy wallet chunks | SDK 72.09 kB, HOT Wallet 278.02 kB, Ledger 50.70 kB, WalletConnect 364.82 kB (only when enabled) | Vite build output |
| Visual QA | 27 headless Chromium screenshots at 360/768/1280/1440 px, plus wallet picker and Varial in-app guidance at 360/1280 px | `docs/design-references/screenshots/m7/` |
| Disk free | 97 GB (50% used) | `df -h /` |
