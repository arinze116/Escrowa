# Escrowa

[![Contract CI](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml/badge.svg)](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml)

Escrowa is a testnet-only escrow product for social-commerce sellers: a Soroban
contract on Stellar that holds a buyer's payment until delivery is confirmed,
a timeout expires, or an arbiter resolves a dispute.

> **Testnet only.** This repository does not imply real money or a production
> deployment.

## Milestone 1 status

Milestone 1 implements the contract core, state machine, payout rules, events,
storage/TTL handling, and the contract test suite. Deployment and the web app
are scheduled for later milestones.

- Contract: **implemented and locally tested** (17 tests)
- WASM build: **verified locally** with `stellar contract build` (not deployed)
- Testnet contract ID: **not yet available** (Milestone 2)
- Web app: **not yet implemented** (Milestone 3)

See `docs/ARCHITECTURE.md`, `docs/TEST_PLAN.md`, `SYSTEM.md`, and `MODULES.md`
for the design, test coverage, and security invariants.

## Decisions (PRD Section 15)

- **Windows:** `60` seconds minimum through `30` days maximum for both ship and
  confirm windows. Short windows are allowed on testnet so judges can exercise
  timeout paths quickly; the UI will mark short windows as a demo setting.
- **Frontend:** deferred to Milestone 3. The planned choice is React + Vite +
  TypeScript with `@stellar/stellar-sdk` and Freighter.
- **Test token:** deferred to Milestone 2. The contract accepts any SEP-41 token
  address; testnet token selection will be documented with the deployment.
- **Arbiter-timeout split:** not implemented in Milestone 1 (stretch item).
- **Indexing:** per-address persistent `UserDeals` list capped at `200` entries
  per address. This is simple for Milestone 1; a production indexer can replace
  it later if the cap becomes limiting.

## PRD deviations

- `open_dispute` takes an explicit `caller: Address` argument. Soroban has no
  implicit `msg.sender`, so the contract authenticates the supplied address and
  checks that it is either the buyer or the seller.
- `title_hash` was omitted as permitted by PRD Section 7.2; the on-chain short
  `title` is kept and limited to 80 bytes.
- `get_deal` and `get_config` return contract errors (`DealNotFound` and
  `NotInitialized`) rather than panicking.

## Repository layout

```text
contracts/escrow/   Rust Soroban contract and tests
apps/web/           Web app placeholder (Milestone 3)
packages/bindings/  Generated TypeScript bindings placeholder (Milestone 2)
scripts/            Deploy/e2e/faucet scripts placeholder (Milestone 2)
docs/               PRD, architecture, test plan, demo script, ADRs
.github/workflows/  Contract CI
SYSTEM.md           Design decisions, numbers, and protected rules
MODULES.md          Module contracts and red-test mapping
```

## Prerequisites

- Rust toolchain with `wasm32v1-none`
- Stellar CLI `30.1.0`
- Node.js 22 and pnpm 10 for the later web milestone

## Contract commands

```bash
cargo fmt --all -- --check
cargo clippy --all-targets -- -D warnings
cargo test --all-targets
stellar contract build --manifest-path Cargo.toml --locked
```

Verified locally with `rustc 1.100.1`, `soroban-sdk = "=30.1.0"`,
`stellar 30.1.0`, and target `wasm32v1-none`. The release build produces
`target/wasm32v1-none/release/escrowa_escrow.wasm` (15,192 bytes optimized,
Wasm hash `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce`
at Milestone 1). No contract has been deployed.

To run offline when dependencies are already cached:

```bash
CARGO_NET_OFFLINE=true cargo test --all-targets --offline
CARGO_NET_OFFLINE=true stellar contract build --manifest-path Cargo.toml --locked
```

## Contract API summary

- `init(admin, fee_bps, fee_recipient)`
- `create_deal(seller, buyer, arbiter, token, amount, title, ship_window_secs, confirm_window_secs) -> u64`
- `fund_deal(deal_id, buyer)`
- `mark_shipped(deal_id)`
- `confirm_delivery(deal_id)`
- `claim_after_timeout(deal_id)`
- `refund_unshipped(deal_id)`
- `seller_cancel(deal_id)`
- `cancel_open(deal_id)`
- `open_dispute(deal_id, caller)`
- `resolve(deal_id, seller_wins)`
- `get_deal(deal_id)`, `get_user_deals(addr)`, `get_config()`

## Security notes

- Testnet only.
- The arbiter is a trusted party per deal.
- Token risk exists for arbitrary SEP-41 tokens; the demo will use a documented
  testnet token.
- Every mutating function authenticates its actor with Soroban `require_auth`.
- No admin function can move user funds; the fee is fixed at initialization and
  snapshotted per deal.
- Contract balance returns to zero after every terminal settlement flow (tested).

## Future work

- Reputation and ratings for sellers and buyers
- Decentralized arbiter marketplace and multi-sig arbitration
- Milestone payments and partial refunds
- Arbiter-timeout 50/50 split (PRD stretch item C14)
- Mobile wallet integrations and local on/off-ramps
- Mainnet deployment after the hackathon

## Hackathon statement

Built during the Stellar Hacks: Full Orbit hackathon window (from December 14,
2026). Milestone 1 covers the contract core; deployment, frontend, and demo
video are planned for Milestones 2–5.
