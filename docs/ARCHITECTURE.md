# Escrowa Architecture

Escrowa is a testnet-only escrow system for social-commerce sellers. A seller
creates a deal, a buyer locks a SEP-41 token payment in a Soroban contract, and
the contract releases or refunds the funds according to the deal state machine.

> **Status:** Milestone 4. The contract is deployed and initialized on Stellar
> testnet, TypeScript bindings are generated and typecheck cleanly, the
> four-path testnet e2e passes, five demo deals are seeded, and the web app is
> implemented in `apps/web` with multi-wallet support through Stellar Wallets
> Kit.

## Components

| Component | Path | Responsibility |
|---|---|---|
| Escrow contract | `contracts/escrow/` | Holds funds, enforces the state machine, pays seller/fee recipient, refunds buyer, emits events |
| Web app | `apps/web/` | Mobile-first Vite/React app: create/view/fund/confirm/dispute/resolve deals on testnet |
| Bindings | `packages/bindings/` | Generated TypeScript bindings for the deployed testnet contract |
| Scripts | `scripts/` | Testnet e2e, demo-seeding, and guarded redeploy scripts |

There is no custom backend. The web app reads from Soroban RPC and writes
through the user's connected Stellar wallet using Stellar Wallets Kit (PRD
Section 14.4).

## State machine

```mermaid
stateDiagram-v2
    [*] --> Open: create_deal
    Open --> Funded: fund_deal
    Open --> Cancelled: cancel_open
    Funded --> Shipped: mark_shipped
    Funded --> Refunded: refund_unshipped (buyer, after ship window)
    Funded --> Refunded: seller_cancel
    Shipped --> Released: confirm_delivery
    Shipped --> Released: claim_after_timeout (after confirm window)
    Shipped --> Disputed: open_dispute
    Disputed --> Resolved: resolve
    Released --> [*]
    Refunded --> [*]
    Resolved --> [*]
    Cancelled --> [*]
```

Terminal states are `Released`, `Refunded`, `Resolved`, and `Cancelled`. No
function may transition out of a terminal state.

## Storage layout

| Storage | Key | Value | Notes |
|---|---|---|---|
| Instance | `Config` | `Config { admin, fee_bps, fee_recipient, next_id }` | One per contract; initialized once |
| Persistent | `Deal(id)` | `Deal` | One per deal; includes a fee snapshot |
| Persistent | `UserDeals(address)` | `Vec<u64>` | Seller/buyer dashboard index; capped at `200` entries per address |

TTL constants in `contracts/escrow/src/storage.rs`:

- Persistent threshold: `120_960` ledgers (~7 days at 5 s/ledger, TARGET)
- Persistent extend-to: `3_110_400` ledgers (~180 days at 5 s/ledger, TARGET)
- Instance threshold/extend-to: the same values

Every read or write of a stored entry extends its TTL. The constants are design
targets, not measurements.

## Contract API

| Function | Caller | Preconditions | Effects |
|---|---|---|---|
| `init(admin, fee_bps, fee_recipient)` | `admin` | Not initialized; `fee_bps <= 500` | Stores `Config` |
| `create_deal(seller, buyer, arbiter, token, amount, title, ship_window_secs, confirm_window_secs)` | `seller` | `amount > 0`; fee multiplication does not overflow; windows in `[60 s, 30 days]`; title `<= 80` bytes; seller, arbiter, and optional buyer distinct | Creates `Open` deal, indexes for seller, emits `deal_created` |
| `fund_deal(deal_id, buyer)` | `buyer` | Status `Open`; preassigned buyer matches; buyer not seller/arbiter | Transfers `amount` to contract; sets buyer/`funded_at`; status `Funded`; indexes buyer; emits `deal_funded` |
| `mark_shipped(deal_id)` | `seller` | Status `Funded` | Sets `shipped_at`; status `Shipped`; emits `deal_shipped` |
| `confirm_delivery(deal_id)` | `buyer` | Status `Shipped` | Pays seller `amount - fee` and fee recipient `fee`; status `Released`; emits `deal_released` |
| `claim_after_timeout(deal_id)` | `seller` | Status `Shipped`; `now > shipped_at + confirm_window_secs` | Same payout as `confirm_delivery`; status `Released`; emits `deal_released` |
| `refund_unshipped(deal_id)` | `buyer` | Status `Funded`; `now > funded_at + ship_window_secs` | Refunds full amount; status `Refunded`; emits `deal_refunded` |
| `seller_cancel(deal_id)` | `seller` | Status `Funded` | Refunds full amount; status `Refunded`; emits `deal_refunded` |
| `cancel_open(deal_id)` | `seller` | Status `Open` | Status `Cancelled`; emits `deal_cancelled` |
| `open_dispute(deal_id, caller)` | Buyer or seller | Status `Shipped`; `now <= shipped_at + confirm_window_secs`; caller is buyer or seller | Sets `disputed_at`; status `Disputed`; emits `deal_disputed` |
| `resolve(deal_id, seller_wins)` | `arbiter` | Status `Disputed` | Seller wins: pay seller minus fee. Buyer wins: refund buyer in full. Status `Resolved`; emits `deal_resolved` |
| `get_deal(deal_id)` | Anyone | Deal exists | Read-only |
| `get_user_deals(addr)` | Anyone | None | Read-only |
| `get_config()` | Anyone | Initialized | Read-only |

## Payout rules

- `fee = amount * fee_bps / 10_000` with integer division (floor).
- `seller_amount = amount - fee`.
- Fee is paid to `fee_recipient` only when the seller is paid, in the same
  transaction as the seller payout. If `fee == 0`, the fee transfer is skipped.
- Refunds to the buyer carry no fee.
- The fee rate is snapshotted into each `Deal` at creation, so later config
  changes cannot alter existing deals. There is no admin `set_fee` function;
  the fee is fixed at `init` (owner decision for Milestone 2).
- Arithmetic uses checked operations. `create_deal` rejects amounts whose fee
  multiplication would overflow, and `fee_split` checks again at payout time.

## Security model

- Every mutating entrypoint calls `require_auth()` on the acting address.
- State is updated before external token transfers (check-effects-interactions).
- Status guards prevent double release, double refund, and transitions out of
  terminal states.
- Deals reject seller/buyer/arbiter collisions at creation and funding.
- The contract never holds funds for a terminal deal. The local test suite and
  the testnet e2e both assert that the contract token balance returns to zero
  (or its pre-flow value) after every settlement flow.
- No admin function can move user funds.
- `open_dispute` takes an explicit `caller: Address`; the contract authenticates
  it and rejects callers who are neither buyer nor seller.

## Known limitations

- **Testnet only.** No mainnet deployment or real funds.
- **Trusted arbiter.** A single arbiter per deal can resolve disputes. There is
  no multi-sig or decentralized arbiter marketplace.
- **Arbiter timeout split is not implemented** (PRD stretch item C14).
- **Arbitrary SEP-41 token risk.** The contract accepts any token address; a
  malicious or non-standard token could behave unexpectedly. The demo uses
  Stellar's native XLM Stellar Asset Contract on testnet.
- **User index cap.** Each address can index at most 200 deals. A production
  indexer can replace this later.
- **No admin fee update.** The fee is fixed at initialization (`100` bps on
  testnet); there is no `set_fee` function.

## Web app architecture

`apps/web` is a Vite 8 + React 19 + TypeScript 5.9 + Tailwind CSS 4 single-page
app. Vite's `envDir` points at the repository root so the same `.env.example`
works for local development and CI. Missing or invalid required variables
render a configuration error screen instead of a blank page.

| Route | Component | Data and actions |
|---|---|---|
| `/` | `LandingPage` | Static product explanation, example receipt, contract explorer link |
| `/create` | `CreatePage` | Validates the form, calls `create_deal` through the wallet, shows a share receipt with copy and WhatsApp links |
| `/deal/:id` | `DealPage` | Parses the ID, reads `get_deal`, merges RPC + local tx history, shows timeline, live countdown, role-aware actions, and Details |
| `/dashboard` | `DashboardPage` | Selling/Buying use `get_user_deals`; Arbitrating reads `next_id` from `get_config` and scans deals client-side for the connected arbiter |
| `/demo` | `DemoPage` | Reads `VITE_DEMO_DEAL_IDS` and renders the seeded deals with status badges and links |
| `/help` | `HelpPage` | Supported Stellar wallets, Testnet switch, Friendbot link, Varial-mobile guidance, and role walkthroughs |
| `*` | `NotFoundPage` | Friendly 404 with links home and to the demo |

Source layout:

| Folder | Responsibility |
|---|---|
| `src/lib/` | Pure domain logic: amounts/stroops, countdowns, role/status action matrix, error mapping, validation, deal normalization, config, share links, wallet helpers, transaction builders |
| `src/context/` | `ConfigContext`, `WalletContext`, `AppProviders`, and the dark-only theme bootstrap |
| `src/hooks/` | `useNow` (live countdown tick) and `useDocumentTitle` |
| `src/components/` | Layout, brand mark, network warning, wallet menu, status badge, timeline, countdown, action panel, share receipt, tx status, details disclosure |
| `src/pages/` | Route components |

### Read path

1. `createEscrowClient(config)` instantiates the generated bindings `Client`
   with the contract ID, network passphrase, and RPC URL.
2. `fetchDeal` calls `get_deal`; `fetchUserDeals` calls `get_user_deals`;
   `fetchArbiterDeals` calls `get_config` for `next_id`, scans `1..next_id`
   with bounded concurrency, and filters by arbiter.
3. Binding `Result` values and simulation errors are converted to `AppError`
   with a mapped, human-readable message.
4. `DealPage` combines on-chain events from `server.getEvents` with tx hashes
   saved in `localStorage`; the chain remains the source of truth.

### Write path

1. `ActionPanel` / `CreatePage` derive the available action from the viewer's
   role and deal status, then call `submitDealAction` / `submitCreateDeal`.
2. The bindings build and simulate the invocation with the connected public
   key. Simulation failures are mapped before signing.
3. `AssembledTransaction.signAndSend` asks the connected Stellar wallet
   through the lazy-loaded Stellar Wallets Kit adapter to sign (including
   `signAuthEntry` when a binding requires auth entry signing), submits the
   transaction, and polls for confirmation. `TxStatus` reports building,
   simulating, waiting for wallet approval, submitting, pending, success with
   explorer link, or error.
4. After success, the deal is refetched from Soroban RPC and the page updates.
   The tx hash and event label are also stored per contract/deal in
   `localStorage`.

### Error handling

- All 15 escrow contract error codes (`1`–`15`) map to plain-language messages.
- Native XLM SAC token error codes (`4`, `5`, `6`, `8`, `10`, `11`, `12`, `13`,
  `14`, `15`) are mapped separately; diagnostic events identify whether the
  escrow or token contract failed when codes overlap (e.g. token #10 balance
  error vs escrow #10 buyer mismatch).
- Wallet rejection, insufficient balance, missing trustline, network/RPC
  failures, and unknown errors have dedicated messages. Insufficient balance
  includes a Friendbot link for the connected address.

### Wallet and network

`WalletContext` wraps `@creit.tech/stellar-wallets-kit` 2.8.0 and loads the
kit with dynamic imports only when the user connects, so wallet modules stay
out of the landing entry chunk. The adapter initializes the kit with
`Networks.TESTNET` and the Escrowa dark theme, then exposes
`defaultModules()` plus explicit HOT Wallet and Ledger modules. That ships 17
wallet modules: Albedo, Varial, Fordefi, Rabet, xBull, LOBSTR, Hana Wallet,
Klever Wallet, OneKey Wallet, Bitget Wallet, Cactus Link, D'CENT Wallet,
Scopuly, MetaMask, GHOSTSIG, HOT Wallet, and Ledger. WalletConnect is
registered only when the public `VITE_WALLETCONNECT_PROJECT_ID` variable is
set; the current deployment leaves it empty. Trezor is omitted because it
requires app metadata and contact configuration.

On reconnect, the app restores only the selected wallet id and public address
from `localStorage`; no secrets are stored. Where a wallet exposes
`getNetwork`, the adapter compares its passphrase with the configured Testnet
passphrase and shows a quiet wrong-network warning. Wallets that cannot report
their network are flagged as unverified rather than as connected to mainnet.
Before every `signTransaction` or `signAuthEntry` call, a hard guard rejects any
passphrase that is not exactly `Test SDF Network ; September 2015`, so the app
never asks a wallet to sign a mainnet transaction. The Varial mobile in-app
browser injects only a beacon and user agent, no wallet methods, so the adapter
detects that context and shows guidance plus alternate wallets instead of a
"not installed" error. Varial mobile signing itself goes over WalletConnect and
is blocked in this deployment until a Reown project ID is configured.

### Design and deployment

The visual system is documented in `design.md` (Escrowa midnight receipts:
dark-only void-black canvas, hairline dividers, flat receipt rows, one rationed
coral mark, functional icons only, measured contrast, and the dark-only
cleanup). The top testnet banner strip was removed in the final M6 pass;
testnet is stated in the nav badge, hero trust line, Help copy, footer, and
deal notices. Headless Chromium screenshots at 360, 768, 1280, and 1440 px for
every web route, plus the wallet picker and Varial in-app guidance at 360 and
1280 px, are in `docs/design-references/screenshots/m7/`.

For Vercel, the project root is `apps/web`. `apps/web/vercel.json` installs the
workspace filter, builds `@escrowa/web`, outputs `dist`, and rewrites SPA routes
to `index.html`. Public `VITE_*` variables are set in the host; see
`.env.example` and `README.md`.

## Deployment

Deployed on **Stellar testnet** on 2026-12-21 and initialized with
`fee_bps = 100`.

| Item | Value |
|---|---|
| Contract ID | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| WASM hash | `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce` |
| WASM size | 15,192 bytes optimized |
| Native XLM SAC token ID | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Admin | `GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL` |
| Fee | `100` bps (1%) |
| Fee recipient | `GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS` |
| Demo arbiter | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |
| Upload tx | `7830dd4a24645e79cdce9d0a9173c6d563ac4f5a8996f9741fbea137b4922e85` |
| Deploy tx | `9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef` |
| Init tx | `45799c9ddbd08cdac8f24ac66867d1d2704840628d3a668ac5d64aad8a7c06eb` |

Explorer:
[contract](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV)

Initialization arguments: `admin = GBVJ7...LJOXL`,
`fee_bps = 100`, `fee_recipient = GB5UL...CRHS`. On-chain `get_config()`
returned `next_id = 1` immediately after initialization. The token is the
native XLM Stellar Asset Contract; no trustlines are required. The contract
ID is also recorded in `.env.example` and `README.md`.

The testnet e2e evidence is in `docs/evidence/E2E_TESTNET.md`. The five seeded
demo deals (IDs 14–18) and their states are in `docs/DEMO_SCRIPT.md`, reseeded
2026-12-24 with `bash scripts/seed-demo.sh --all` after deal 10 was funded in
the owner's manual Varial test; deal 18 (`Demo Open - anyone can fund`, no
preassigned buyer) create tx
`bf0ac4b6ef9d144cec53faaff6ade98e1a77b72b0223038393dcba0e440826c7`.

> Stellar testnet can be reset. A reset invalidates this contract ID and the
> funded accounts; run `bash scripts/deploy-testnet.sh --confirm` (or follow
> the manual steps in `scripts/README.md`) to redeploy and regenerate bindings.

## CI

The contract test suite has 17 tests (see `docs/TEST_PLAN.md`). The
`.github/workflows/contract-ci.yml` runs two jobs:

Contract checks:

1. `cargo fmt --all -- --check`
2. `cargo clippy --all-targets -- -D warnings`
3. `cargo test --all-targets`
4. `bash -n scripts/*.sh`
5. `stellar contract build`

Web checks (Node 22, pnpm 10):

1. `pnpm install --frozen-lockfile`
2. `pnpm --filter @escrowa/bindings build`
3. `pnpm --filter @escrowa/bindings typecheck`
4. `pnpm --filter @escrowa/web lint`
5. `pnpm --filter @escrowa/web typecheck`
6. `pnpm --filter @escrowa/web test` (10 files, 108 tests)
7. `pnpm --filter @escrowa/web build` with the public testnet `VITE_*` values

The testnet e2e (`scripts/e2e-testnet.sh`) runs against the live deployed
contract and is run manually; it is not part of CI because it submits testnet
transactions and waits out 60-second windows. The latest run passed 21/21
assertions (`docs/evidence/E2E_TESTNET.md`).

Web evidence for the initial Milestone 3 build is in `docs/evidence/M3_WEB.md`;
current test results, build size, live reads, and screenshots are summarized
in `README.md`, `docs/TEST_PLAN.md`, and
`docs/design-references/screenshots/m7/`. Manual browser flows are in
`docs/TEST_PLAN.md`.
