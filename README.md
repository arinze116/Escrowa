# Escrowa

[![CI](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml/badge.svg)](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml)

Escrowa is a testnet-only escrow product for social-commerce sellers: a Soroban
contract on Stellar that holds a buyer's payment until delivery is confirmed,
a timeout expires, or an arbiter resolves a dispute.

> **Testnet only.** This repository does not imply real money or a production
> deployment.

**Live demo (Vercel production):** https://escrowa-ivory.vercel.app

![Escrowa landing page](docs/design-references/screenshots/m4/landing-1280.png)

## Judge quick verify (under 5 minutes)

1. Open the [live demo](https://escrowa-ivory.vercel.app/demo): deals 6 to 10 show Open, Funded, Shipped, Disputed, and Open (anyone can fund).
2. Open deal 10, connect a Varial (formerly Freighter) wallet on Stellar testnet, fund it with Friendbot XLM from the `/help` page, and fund the deal. The success state links to the explorer transaction.
3. Verify the contract on [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV).
4. Run the tests: `cargo test --all-targets` (17 contract tests) and `pnpm --filter @escrowa/web test` (85 web tests).
5. Full submission copy and checklist: `docs/SUBMISSION.md`. Demo recording script: `docs/DEMO_SCRIPT.md`.

## How it works

```mermaid
flowchart LR
    Seller[Seller creates deal link] --> Buyer[Buyer funds escrow]
    Buyer --> Ship[Seller marks shipped]
    Ship --> Confirm[Buyer confirms delivery]
    Confirm --> Release[Contract pays seller minus 1% fee]
    Ship --> Dispute[Buyer or seller disputes]
    Dispute --> Arbiter[Arbiter resolves]
    Buyer --> Refund[Ship window expires: buyer refunded]
    Ship --> Timeout[Confirm window expires: seller claims]
```

## Status: Milestones 1-4 complete

- Contract: **live on Stellar testnet** at
  `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV`
- WASM hash: `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce`
  (15,192 bytes optimized)
- Demo token: native XLM Stellar Asset Contract (SAC)
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`; no trustlines
  are needed
- TypeScript bindings: generated in `packages/bindings/`; `typecheck` and
  `build` pass
- Testnet e2e: **4 paths, 21/21 assertions passed**; see
  `docs/evidence/E2E_TESTNET.md`
- Seeded demo deals: IDs **6 (Open), 7 (Funded), 8 (Shipped), 9 (Disputed), 10
  (Open, no preassigned buyer)**; see `docs/DEMO_SCRIPT.md`
- Contract unit tests: 17 passing (`cargo test --all-targets`)
- Web app: **implemented** in `apps/web` (Vite + React + TypeScript + Tailwind)
  with all routes, Varial (formerly Freighter) wallet integration, transaction
  feedback, error mapping, and dashboard tabs
- Web UI: redesigned in Milestone 4 as a dark-only midnight command center
  (`design.md`); all routes, wallet states, actions, countdowns, and deal logic
  are preserved
- Web unit tests: **10 files, 85 tests passing**; lint, typecheck, bindings
  TypeScript check, and `pnpm build` pass
- Hosting: **live on Vercel production** at
  https://escrowa-ivory.vercel.app (project `escrowa`, scope
  `arinzechristian`, root `apps/web`)

Explorer:
[Escrowa contract on Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV)

See `docs/ARCHITECTURE.md`, `docs/TEST_PLAN.md`, `docs/DEMO_SCRIPT.md`,
`scripts/README.md`, `SYSTEM.md`, and `MODULES.md` for design, deployment,
testing, and security invariants.

## Testnet deployment

| Item | Value |
|---|---|
| Network | Stellar testnet (`Test SDF Network ; September 2015`) |
| Contract ID | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| WASM hash | `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce` |
| Native XLM SAC token ID | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Admin | `GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL` |
| Fee | `100` bps (1%) |
| Fee recipient | `GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS` |
| Demo arbiter | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |

Deployment transactions:

| Step | Transaction hash |
|---|---|
| Upload WASM | `7830dd4a24645e79cdce9d0a9173c6d563ac4f5a8996f9741fbea137b4922e85` |
| Deploy contract | `9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef` |
| Init `(admin, 100 bps, fee_recipient)` | `45799c9ddbd08cdac8f24ac66867d1d2704840628d3a668ac5d64aad8a7c06eb` |

Explorer links:
[contract](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV) ·
[upload](https://stellar.expert/explorer/testnet/tx/7830dd4a24645e79cdce9d0a9173c6d563ac4f5a8996f9741fbea137b4922e85) ·
[deploy](https://stellar.expert/explorer/testnet/tx/9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef) ·
[init](https://stellar.expert/explorer/testnet/tx/45799c9ddbd08cdac8f24ac66867d1d2704840628d3a668ac5d64aad8a7c06eb)

The token is Stellar's native XLM SAC on testnet
(`stellar contract id asset --asset native --network testnet`). Buyers and
sellers use their existing testnet XLM balances; no trustline is required.

## Web app

The web app lives in `apps/web`. It is a mobile-first Vite 8 + React 19 +
TypeScript 5.9 + Tailwind CSS 4 single-page app using `@stellar/stellar-sdk`
`17.5.0`, the generated `@escrowa/bindings` client, and `@stellar/varial-sdk`
`7.0.0` for the Varial (formerly Freighter) wallet extension. There is no
backend: reads go directly to Soroban RPC and writes go through the user's
wallet.

| Route | What it does |
|---|---|
| `/` | Landing page: the problem, three-step flow, protections, and CTAs |
| `/create` | Create a deal: title, XLM price, ship/confirm windows with a Demo timing toggle (1 min / 2 min vs 1 day / 7 days), optional buyer, Advanced arbiter (defaults to the demo arbiter), share receipt with copy and WhatsApp links |
| `/deal/:id` | Deal receipt: terms, status badge, timeline, live countdowns, role-aware actions with explanations, and expandable Details with contract ID, deal ID, and tx hashes |
| `/dashboard` | Selling, Buying, and Arbitrating tabs. Selling/Buying use `get_user_deals`; Arbitrating reads `next_id` from `get_config` and scans deals client-side for the connected arbiter |
| `/demo` | The five seeded demo deals with status badges, links, and judge instructions |
| `/help` | Install Varial (formerly Freighter), switch to Testnet, fund with Friendbot, and how to try each role |

The wallet layer connects/disconnects, shows the shortened address, detects a
wrong network with a persistent Testnet warning, and signs transactions built
and simulated by the generated bindings. Every escrow error code (1–15), the
relevant native XLM SAC token errors, wallet rejection, insufficient balance,
missing trustline, and network failures map to human-readable messages.

### Run locally

```bash
cp .env.example .env   # public testnet values only; never commit .env
pnpm install --frozen-lockfile
pnpm --filter @escrowa/web dev
```

Production build and preview:

```bash
pnpm build
pnpm --filter @escrowa/web preview
```

`pnpm build` builds `@escrowa/bindings`, typechecks the web app, and emits
`apps/web/dist/`.

### Web environment variables

Vite reads env files from the repository root (`envDir` in
`apps/web/vite.config.ts`). All are public testnet values; never put secret
keys in any `VITE_*` variable. If a required value is missing or invalid, the
app renders a configuration error screen listing the offending variables.

| Variable | Current testnet value |
|---|---|
| `VITE_STELLAR_NETWORK` | `testnet` |
| `VITE_STELLAR_RPC_URL` | `https://soroban-testnet.stellar.org` |
| `VITE_STELLAR_NETWORK_PASSPHRASE` | `Test SDF Network ; September 2015` |
| `VITE_ESCROW_CONTRACT_ID` | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| `VITE_TOKEN_CONTRACT_ID` | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| `VITE_ARBITER_ADDRESS` | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |
| `VITE_EXPLORER_URL` | `https://stellar.expert/explorer/testnet` |
| `VITE_DEMO_DEAL_IDS` | `6,7,8,9,10` |

### Vercel deployment

The web app is deployed to Vercel production at
**https://escrowa-ivory.vercel.app** (project `escrowa`, scope
`arinzechristian`).

| Setting | Value |
|---|---|
| Root Directory | `apps/web` |
| Framework Preset | Vite |
| Install Command | `pnpm install` |
| Build Command | `pnpm build` |
| Output Directory | `dist` |
| Node.js | `22.x` |

The project is connected to the GitHub repository and deploys pushes to `main`
automatically. `apps/web/vercel.json` defines the Vite preset, install/build
commands, output directory, and the SPA rewrite `/(.*)` to `/index.html`.
Vercel serves files from `dist/` before applying rewrites, so `/deal/:id`,
`/dashboard`, `/demo`, `/help`, and `/create` load `index.html` directly.
Because the project root is `apps/web` and the app depends on the workspace
package `@escrowa/bindings`, the build relies on Vercel's default "Include files
outside the root directory in the Build Step" setting (enabled for new
projects). If that setting is disabled, the build cannot read the repo-root
`pnpm-workspace.yaml` or `packages/bindings`.

All eight public `VITE_*` variables in the table above are configured in
Vercel for both Production and Preview. Never add a secret key to Vercel.

Manual deploy from the repository root (the CLI uses the project's `apps/web`
root directory):

```bash
vercel deploy --prod --project escrowa
```

If automatic Git deploys are ever disconnected, reconnect `arinze116/Escrowa`
from the Vercel dashboard under **Project Settings → Git → Connect Git
Repository**, keeping the Root Directory at `apps/web`.

### Web tests and visual QA

- Bindings TypeScript check: `pnpm --filter @escrowa/bindings typecheck` and
  `pnpm --filter @escrowa/bindings build` pass (not verified in Milestone 2).
- Web checks: `pnpm --filter @escrowa/web lint`, `typecheck`, and `test` pass;
  **10 test files, 85 tests**.
- Build: `pnpm build` succeeds.
- Screenshots at 360 px, 768 px, and 1280 px for landing, create, deal 10,
  deal 9, dashboard, demo, and help: `docs/design-references/screenshots/m4/`
  (dark-only design system in `design.md`).
- Manual browser test script for happy path, timeout claim, refund, dispute and
  resolution, cancellations, wrong network, wallet rejection, insufficient
  balance, and RPC failure: `docs/TEST_PLAN.md`.
- M3 functional evidence: `docs/evidence/M3_WEB.md`; M4 visual QA is recorded
  in `docs/design-references/screenshots/m4/` and `docs/TEST_PLAN.md`.

Known limitations: live Varial signing needs a browser with the extension
(headless Chromium cannot approve wallet requests), the Arbitrating tab scans
all deals client-side, and the main JS bundle is about 1.07 MB minified
(~257 kB gzip), so Vite emits a chunk-size warning.

## End-to-end test (testnet)

`scripts/e2e-testnet.sh` runs four flows against the deployed contract and
asserts exact XLM balance changes (including transaction fees paid by the
source accounts) and that the contract balance returns to its pre-flow value.

```bash
bash scripts/e2e-testnet.sh
```

Latest run: **21/21 assertions passed**. Full output:
`docs/evidence/E2E_TESTNET.md`.

| Path | Deal ID | Key transactions |
|---|---|---|
| Happy: create → fund → ship → confirm | 2 | create `76143aae8cf8535d7144c62c8523bad9af5b5c26bf598eccb07b44afac0e3844`, confirm `a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6` |
| Timeout: create → fund → ship → wait → claim | 3 | ship `40e59fc6f9da096caa12f427c64c1db163627d27f53da9bfec21c6e25bc816cc`, claim `b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb` |
| Refund: create → fund → wait → refund | 4 | fund `f88b6890633c6e4c1fdafab6dfcda9b1c23002a6b12b1e13689c827c29f63f8a`, refund `1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68` |
| Dispute: create → fund → ship → open → resolve | 5 | dispute `4b616a0017cd5aabd52979a4a18f852afa3566b612652e437e3bebe32f189d32`, resolve `5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8` |

All e2e transactions used the throwaway CLI identities `e2e-seller`,
`e2e-buyer`, and `e2e-arbiter`. Their secrets stay in the local Stellar CLI key
store and are never written to the repository.

## Seeded demo data

Five demo deals use the real demo arbiter
`GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ`, with
`e2e-seller` as seller. Deals 6–9 have `e2e-buyer` as buyer; deal 10 has **no
preassigned buyer** so a judge can fund it from any testnet wallet. Each is
5 XLM (50,000,000 stroops) with 30-day windows.

| State | Deal ID | Title | Key tx |
|---|---:|---|---|
| Open | 6 | Demo Open - Handmade leather bag | `19c43535e0ced714aa4ff28ca69426a4627103b0b242a5d2b63d5108bad243e1` |
| Funded | 7 | Demo Funded - Limited sneaker drop | `1b8c78889bbb6a8fd7e6872ddeb94542f40471ace185c303529af887bdee68e8` |
| Shipped | 8 | Demo Shipped - Custom denim jacket | `ea99c4e8007e59273b743341cc13c89d3e21e5033e0f713f507d3674adaaaa82` |
| Disputed | 9 | Demo Disputed - Vintage watch | `faaae0a079d2e81c81ec0a2b1b18cefb761bd3bac344970aa110256c621f75d1` |
| Open (no buyer) | 10 | Demo Open - anyone can fund | `b5831208e581772f7d63acc6d25006f606211d79cc209a28ec48497ac4879a85` |

The contract holds 15 XLM for deals 7, 8, and 9; the Open deals 6 and 10 hold
0. Deal 9 is waiting for the real arbiter to resolve it from their wallet; do
not resolve it from scripts or tests. Deal 10 was added in Milestone 3 with
`bash scripts/seed-demo.sh --only-anyone-open`. See `docs/DEMO_SCRIPT.md` for
all transaction hashes and resolution steps.

## Decisions (PRD Section 15)

- **Windows:** `60` seconds minimum through `30` days maximum for both ship and
  confirm windows. Short windows are allowed on testnet so judges can exercise
  timeout paths quickly; the UI will mark short windows as a demo setting.
- **Fee:** fixed at initialization (`100` bps on testnet). There is no
  `set_fee` function (owner decision for Milestone 2). The fee is snapshotted
  into each deal at creation.
- **Test token:** native XLM Stellar Asset Contract on testnet
  (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`). No trustlines
  are required.
- **Frontend:** React 19 + Vite 8 + TypeScript 5.9 + Tailwind CSS 4, consuming
  `packages/bindings/` and `@stellar/stellar-sdk` 17.5.0. Wallet integration
  uses `@stellar/varial-sdk` 7.0.0 (Varial, formerly Freighter).
- **Wallet library:** `@stellar/varial-sdk` was chosen because Freighter has
  been renamed Varial; its default export exposes the Freighter-compatible
  `isConnected`, `requestAccess`, `getAddress`, `getNetworkDetails`,
  `signTransaction`, and `disconnect` methods.
- **Theme:** dark only. The Milestone 4 redesign forces the midnight command
  center palette (`#040506` canvas), sets `color-scheme: dark`, and removes the
  retired `escrowa-theme` localStorage preference so older state cannot break
  the UI. There is no light theme or theme toggle.
- **Arbitrating dashboard:** no backend indexer; the tab reads `next_id` from
  `get_config` and scans `1..next_id` client-side, filtering on the deal's
  arbiter. This is acceptable at testnet scale.
- **Demo timing:** the create form defaults to a clearly marked Demo timing
  toggle with 1-minute and 2-minute presets; turning it off exposes 1-day and
  7-day realistic presets.
- **Arbiter-timeout split:** not implemented (PRD stretch item C14).
- **Indexing:** per-address persistent `UserDeals` list capped at `200` entries
  per address. A production indexer can replace it later if the cap becomes
  limiting.

## PRD deviations

- `open_dispute` takes an explicit `caller: Address` argument. Soroban has no
  implicit `msg.sender`, so the contract authenticates the supplied address and
  checks that it is either the buyer or the seller.
- `title_hash` was omitted as permitted by PRD Section 7.2; the on-chain short
  `title` is kept and limited to 80 bytes.
- `get_deal` and `get_config` return contract errors (`DealNotFound` and
  `NotInitialized`) rather than panicking.
- `set_fee` is not implemented; the fee is fixed at `init` by owner decision.
- The wallet integration uses the Varial SDK (`@stellar/varial-sdk`) because
  Freighter has been renamed Varial; the extension still uses the
  Freighter-compatible wallet API.
- The dashboard's Arbitrating tab scans all deals client-side from `next_id`
  instead of using a backend indexer (PRD Section 15 allowed choosing the
  indexing approach).
- A fifth demo deal (deal 10, `Demo Open - anyone can fund`) was added with no
  preassigned buyer, as requested for Milestone 3.
- `scripts/deploy-testnet.sh` requires `--confirm` before deploying a new
  contract and overwriting the generated bindings client, to avoid accidentally
  replacing the live deployment.
- `stellar contract bindings typescript` is marked deprecated in CLI 30.1.0
  (in favour of the JS SDK CLI) but is still used as specified to generate
  `packages/bindings`.

## Repository layout

```text
contracts/escrow/   Rust Soroban contract and 17 unit tests
apps/web/           Vite + React + TypeScript + Tailwind web app (85 unit tests)
packages/bindings/  Generated TypeScript bindings for the testnet contract
scripts/            Testnet e2e, demo seeding, and redeploy scripts
docs/               PRD, architecture, test plan, demo script, evidence
.github/workflows/  CI (contract + web jobs)
SYSTEM.md           Design decisions, numbers, and protected rules
MODULES.md          Module contracts and red-test mapping
```

## Prerequisites

- Rust toolchain with `wasm32v1-none`
- Stellar CLI `30.1.0`
- Python 3 (used by the bash scripts to parse JSON)
- Node.js 22 and pnpm 10 for the web app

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
WASM hash `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce`,
matching the on-chain hash).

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

## Web app commands

```bash
pnpm install --frozen-lockfile
pnpm --filter @escrowa/bindings typecheck
pnpm --filter @escrowa/bindings build
pnpm --filter @escrowa/web lint
pnpm --filter @escrowa/web typecheck
pnpm --filter @escrowa/web test
pnpm build
pnpm --filter @escrowa/web preview
```

## CI

`.github/workflows/contract-ci.yml` runs two jobs on every push and pull request:

1. **Contract checks:** `cargo fmt --all -- --check`, `cargo clippy --all-targets
   -- -D warnings`, `cargo test --all-targets`, `bash -n scripts/*.sh`, and
   `stellar contract build`.
2. **Web checks:** pnpm 10 + Node 22, `pnpm install --frozen-lockfile`, bindings
   build and typecheck, web lint, typecheck, Vitest, and production build with
   the public testnet `VITE_*` variables.

## Testnet reset and redeploy

Stellar testnet can be reset. A reset removes deployed contracts and funded
accounts, so the contract must be redeployed, the e2e keys recreated/funded,
bindings regenerated, and the IDs in `.env.example`, `README.md`,
`docs/ARCHITECTURE.md`, and `docs/DEMO_SCRIPT.md` updated. Step-by-step
commands are in `scripts/README.md`; after a reset, `bash
scripts/deploy-testnet.sh --confirm` performs the build, upload, deploy, init,
config verification, and bindings regeneration in one guarded step.

## Security notes

- Testnet only; never commit secret keys, seed phrases, or `.env` files.
- The arbiter is a trusted party per deal.
- Token risk exists for arbitrary SEP-41 tokens; the demo uses the documented
  native XLM SAC.
- Every mutating function authenticates its actor with Soroban `require_auth`.
- No admin function can move user funds; the fee is fixed at initialization and
  snapshotted per deal.
- Contract balance returns to zero after every terminal settlement flow (tested
  locally and on testnet).

## Future work

- Reputation and ratings for sellers and buyers
- Decentralized arbiter marketplace and multi-sig arbitration
- Milestone payments and partial refunds
- Arbiter-timeout 50/50 split (PRD stretch item C14)
- Mobile wallet integrations and local on/off-ramps
- Mainnet deployment after the hackathon

## Hackathon statement

Built during the Stellar Hacks: Full Orbit hackathon window (from December 14,
2026). Milestones 1–3 cover the contract core, testnet deployment, and the web
app; Milestone 4 polish is in progress; Milestone 5 covers the demo video and DoraHacks submission (target 2026-12-28, deadline 2026-12-29 20:00 UTC).
