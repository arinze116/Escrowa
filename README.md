# Escrowa

[![CI](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml/badge.svg)](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml)

Escrowa is escrow for social-commerce sellers who close sales in WhatsApp and
Instagram DMs. A seller creates a deal link, the buyer pays into a Soroban
contract on Stellar, and the payment is held safely until delivery is
confirmed, a window expires, or a named arbiter resolves a dispute. There is
no backend and no custodial wallet. The web app reads deal state from Stellar
RPC and signs transactions through any supported Stellar wallet using Stellar
Wallets Kit.

> **Testnet only.** Escrowa runs on Stellar testnet with test XLM. No real
> money and no mainnet deployment.

- **Live demo:** https://escrowa-app.vercel.app
- **Demo deals:** https://escrowa-app.vercel.app/demo
- **Demo video:** Recording in progress. Target submit 2026-12-28; hackathon
  deadline 2026-12-29 20:00 UTC.

![Escrowa landing page](docs/design-references/screenshots/m7/landing-1280.png)

Mobile layout: [landing-360.png](docs/design-references/screenshots/m7/landing-360.png).
Wallet picker: [360](docs/design-references/screenshots/m7/wallet-picker-360.png) and
[1280](docs/design-references/screenshots/m7/wallet-picker-1280.png).
Screenshot QA for every route is in `docs/design-references/screenshots/m7/`, including
the [Varial in-app guidance](docs/design-references/screenshots/m7/varial-inapp-guidance-360.png)
and the earlier [logo candidate sheet](docs/design-references/screenshots/m6/logo-candidates.png).

## Judge quick verify (under 5 minutes)

| Step | Where | Expected |
|---|---|---|
| 1 | Open [the demo deals page](https://escrowa-app.vercel.app/demo) | Deals 6 to 10 show `Open`, `Funded`, `Shipped`, `Disputed`, and `Open` with no preassigned buyer. Deal 9 stays `Disputed`; it is reserved for the demo arbiter. |
| 2 | Open [deal 10](https://escrowa-app.vercel.app/deal/10) and connect any supported Stellar wallet on testnet (Varial extension, xBull, Albedo, LOBSTR, Hana, and others) | Deal 10 is 5 XLM, `Open`, and has no buyer. If your wallet has no test XLM, use Friendbot from `/help`. Click **Fund this deal**, approve in the wallet, and wait for the pending to success state and explorer link. Inside the Varial mobile app, WalletConnect is not enabled on this deployment; open Escrowa in a desktop browser or use Albedo or xBull. |
| 3 | Open [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV) | The deployed contract, WASM hash `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce`, and deployment transactions are visible. |
| 4 | Run the test commands below | `cargo test --all-targets`: 17 passed. `pnpm --filter @escrowa/web test`: 108 passed. |
| 5 | Read [docs/SUBMISSION.md](docs/SUBMISSION.md) and [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) | Submission copy, seeded deal IDs, sample transaction hashes, and the recording plan. |

No wallet installed? Every route still renders, and `/help` links supported
wallets and Friendbot. Albedo works in the browser with no install; Varial, xBull,
LOBSTR, and Hana use a browser extension or their own app.

## How it works

```mermaid
flowchart LR
    A["Seller creates a deal link"] --> B["Buyer funds the deal"]
    B --> C["Payment held safely in escrow"]
    C --> D["Seller marks shipped"]
    D --> E["Buyer confirms delivery"]
    E --> F["Contract pays seller minus 1% fee"]
    D --> G["Buyer or seller opens a dispute"]
    G --> H["Arbiter pays seller or refunds buyer"]
    C --> I["Ship window expires: buyer refunds"]
    D --> J["Confirm window expires: seller claims"]
```

The contract has eight states. Four are terminal and no function can move a
deal out of them.

| State | Meaning | Next states |
|---|---|---|
| `Open` | Deal exists; no payment held | `Funded`, `Cancelled` |
| `Funded` | Payment held safely in the contract | `Shipped`, `Refunded` |
| `Shipped` | Seller marked the item shipped | `Released`, `Disputed` |
| `Disputed` | Either party opened a dispute | `Resolved` |
| `Released` (terminal) | Seller paid, fee recipient paid the 1% fee | none |
| `Refunded` (terminal) | Buyer refunded in full; no fee | none |
| `Resolved` (terminal) | Arbiter chose seller or buyer | none |
| `Cancelled` (terminal) | Seller cancelled an unfunded deal | none |

Payout rule: `fee = floor(amount * fee_bps / 10_000)` and
`seller_amount = amount - fee`. The fee is paid only when the seller is paid,
in the same transaction. Buyer refunds return the full amount with no fee.

| Path | Steps | Money movement |
|---|---|---|
| Happy path | `create_deal` -> `fund_deal` -> `mark_shipped` -> `confirm_delivery` | 99% seller, 1% fee recipient |
| Timeout claim | `create_deal` -> `fund_deal` -> `mark_shipped` -> wait past confirm window -> `claim_after_timeout` | 99% seller, 1% fee recipient |
| Refund unshipped | `create_deal` -> `fund_deal` -> wait past ship window -> `refund_unshipped` | 100% buyer, no fee |
| Dispute | `create_deal` -> `fund_deal` -> `mark_shipped` -> `open_dispute` -> `resolve` | Seller wins: 99% / 1%. Buyer wins: 100% buyer, no fee |
| Seller cancel | `create_deal` -> `fund_deal` -> `seller_cancel` | 100% buyer, no fee |
| Cancel open | `create_deal` -> `cancel_open` | No funds move |

```mermaid
stateDiagram-v2
    [*] --> Open: create_deal
    Open --> Funded: fund_deal
    Open --> Cancelled: cancel_open
    Funded --> Shipped: mark_shipped
    Funded --> Refunded: refund_unshipped or seller_cancel
    Shipped --> Released: confirm_delivery
    Shipped --> Released: claim_after_timeout
    Shipped --> Disputed: open_dispute
    Disputed --> Resolved: resolve
    Released --> [*]
    Refunded --> [*]
    Resolved --> [*]
    Cancelled --> [*]
```

## Why Stellar and Soroban

- **Fast, low-cost settlement.** Small social-commerce payments need finality
  that does not eat the order value in fees.
- **Native XLM asset contract.** The testnet token is Stellar's native XLM
  Stellar Asset Contract, so judges need no trustlines or custom token setup.
- **Contract-enforced state.** Soroban authentication, persistent storage,
  events, and checked arithmetic fit an escrow with explicit roles and terminal
  states.
- **Typed client integration.** Generated TypeScript bindings and
  `@stellar/stellar-sdk` keep browser transactions aligned with the Rust API.
- **Safe testnet demos.** Stellar testnet plus Friendbot lets judges exercise
  happy, timeout, refund, and dispute paths without real money.

## Architecture

There is no custom backend. The browser reads directly from Soroban RPC and
writes through the user's wallet.

```mermaid
flowchart LR
    Web["apps/web React SPA"] -->|"reads, simulate, submit"| RPC["Soroban RPC (testnet)"]
    Web -->|"sign transaction"| Wallet["Supported Stellar wallet (Stellar Wallets Kit)"]
    Web --> Bindings["packages/bindings"]
    RPC --> Contract["Escrowa contract"]
    Contract -->|"transfer or refund"| Token["Native XLM SAC"]
```

- **Reads:** `get_deal`, `get_user_deals`, `get_config`, and contract events
  over Soroban RPC. The Arbitrating dashboard reads `next_id` from
  `get_config` and scans deals client-side.
- **Writes:** the app builds and simulates a transaction with the generated
  bindings and `@stellar/stellar-sdk`, asks the wallet to sign it, submits it
  to RPC, polls for the result, shows pending or success state with an explorer
  link, then refetches the deal.
- **Contract:** holds funds, enforces the state machine, authenticates every
  actor, and emits one event per transition. No admin function can move user
  funds.
- **Bindings:** `packages/bindings` is generated from the deployed contract
  and compiled by the web app. Nothing in the browser talks to a private
  service.

### Repository layout

```text
contracts/escrow/   Rust Soroban contract and 17 unit tests
apps/web/           Vite + React + TypeScript + Tailwind web app (108 unit tests)
packages/bindings/  Generated TypeScript bindings for the testnet contract
scripts/            Testnet e2e, demo seeding, and guarded redeploy scripts
docs/               PRD, architecture, test plan, demo script, evidence
.github/workflows/  CI (contract and web jobs)
design.md           Escrowa midnight receipts design system (M6 final pass)
SYSTEM.md           Design decisions, numbers, and protected rules
MODULES.md          Module contracts and red-test mapping
```

## Contract deployment

Network: Stellar testnet (`Test SDF Network ; September 2015`).
RPC: `https://soroban-testnet.stellar.org`.

| Item | Value |
|---|---|
| Contract ID | [`CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV`](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV) |
| WASM hash | `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce` (15,192 bytes optimized) |
| Token (native XLM SAC) | [`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`](https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC) |
| Admin | `GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL` |
| Fee | `100` bps (1%), fixed at `init`; no `set_fee` |
| Fee recipient | `GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS` |
| Demo arbiter | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |

Deployment transactions:

| Step | Transaction |
|---|---|
| Upload WASM | [`7830dd4a24645e79cdce9d0a9173c6d563ac4f5a8996f9741fbea137b4922e85`](https://stellar.expert/explorer/testnet/tx/7830dd4a24645e79cdce9d0a9173c6d563ac4f5a8996f9741fbea137b4922e85) |
| Deploy contract | [`9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef`](https://stellar.expert/explorer/testnet/tx/9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef) |
| Init `(admin, 100 bps, fee_recipient)` | [`45799c9ddbd08cdac8f24ac66867d1d2704840628d3a668ac5d64aad8a7c06eb`](https://stellar.expert/explorer/testnet/tx/45799c9ddbd08cdac8f24ac66867d1d2704840628d3a668ac5d64aad8a7c06eb) |

All addresses above are public testnet values. Signing keys, seed phrases, and
`.env` files never enter the repository.

## Seeded demo deals

Five deals use `e2e-seller` as seller, the real demo arbiter as arbiter, 5 XLM
(`50,000,000` stroops), and 30-day ship and confirm windows. Deals 6 to 9 have
`e2e-buyer` preassigned as buyer. Deal 10 has no preassigned buyer, so any
testnet wallet can fund it.

| Deal | State | Title | Buyer | Key transaction |
|---:|---|---|---|---|
| 6 | `Open` | Demo Open - Handmade leather bag | `e2e-buyer` | [create](https://stellar.expert/explorer/testnet/tx/19c43535e0ced714aa4ff28ca69426a4627103b0b242a5d2b63d5108bad243e1) |
| 7 | `Funded` | Demo Funded - Limited sneaker drop | `e2e-buyer` | [fund](https://stellar.expert/explorer/testnet/tx/1b8c78889bbb6a8fd7e6872ddeb94542f40471ace185c303529af887bdee68e8) |
| 8 | `Shipped` | Demo Shipped - Custom denim jacket | `e2e-buyer` | [ship](https://stellar.expert/explorer/testnet/tx/ea99c4e8007e59273b743341cc13c89d3e21e5033e0f713f507d3674adaaaa82) |
| 9 | `Disputed` | Demo Disputed - Vintage watch | `e2e-buyer` | [open dispute](https://stellar.expert/explorer/testnet/tx/faaae0a079d2e81c81ec0a2b1b18cefb761bd3bac344970aa110256c621f75d1) |
| 10 | `Open` | Demo Open - anyone can fund | none | [create](https://stellar.expert/explorer/testnet/tx/b5831208e581772f7d63acc6d25006f606211d79cc209a28ec48497ac4879a85) |

The contract holds 15 XLM for deals 7, 8, and 9; the Open deals 6 and 10 hold
0. Deal 9 is intentionally left `Disputed` for the real demo arbiter. Do not
resolve it from scripts or tests. Deal 11 is a cancelled UI smoke-test deal and
is not part of the demo set. Full seeding and resolution notes are in
[docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

## Sample testnet transactions

The four-path e2e run on 2026-12-21 passed 21/21 assertions. Every transaction
below is from [docs/evidence/E2E_TESTNET.md](docs/evidence/E2E_TESTNET.md).

| Flow | Deal | Step | Transaction |
|---|---:|---|---|
| Happy path | 2 | `create_deal` | [`76143aae8cf8535d7144c62c8523bad9af5b5c26bf598eccb07b44afac0e3844`](https://stellar.expert/explorer/testnet/tx/76143aae8cf8535d7144c62c8523bad9af5b5c26bf598eccb07b44afac0e3844) |
| Happy path | 2 | `fund_deal` | [`c7a65103c1fe9c5f8d05a8c1560a79bda85809920e49ba7ff5342a32c9790317`](https://stellar.expert/explorer/testnet/tx/c7a65103c1fe9c5f8d05a8c1560a79bda85809920e49ba7ff5342a32c9790317) |
| Happy path | 2 | `mark_shipped` | [`e1ebb9136d9036719c8156eedc442a049f8dc50e42d4f505ca4abbac7fad0188`](https://stellar.expert/explorer/testnet/tx/e1ebb9136d9036719c8156eedc442a049f8dc50e42d4f505ca4abbac7fad0188) |
| Happy path | 2 | `confirm_delivery` | [`a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6`](https://stellar.expert/explorer/testnet/tx/a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6) |
| Timeout claim | 3 | `create_deal` | [`bdfb514b8cfbe592617fd9d4fb12b7290a61cfa0406e25783654de68d7b908f6`](https://stellar.expert/explorer/testnet/tx/bdfb514b8cfbe592617fd9d4fb12b7290a61cfa0406e25783654de68d7b908f6) |
| Timeout claim | 3 | `fund_deal` | [`24904486a7cbfb1abe7980d6d763cd2d488b7f7461ca9bd6664bca1c1c4eaa20`](https://stellar.expert/explorer/testnet/tx/24904486a7cbfb1abe7980d6d763cd2d488b7f7461ca9bd6664bca1c1c4eaa20) |
| Timeout claim | 3 | `mark_shipped` | [`40e59fc6f9da096caa12f427c64c1db163627d27f53da9bfec21c6e25bc816cc`](https://stellar.expert/explorer/testnet/tx/40e59fc6f9da096caa12f427c64c1db163627d27f53da9bfec21c6e25bc816cc) |
| Timeout claim | 3 | `claim_after_timeout` | [`b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb`](https://stellar.expert/explorer/testnet/tx/b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb) |
| Refund unshipped | 4 | `create_deal` | [`8aa33afe9f2237c7ea898b81322c64e6592b425894d868810e9ab6d3e8d4feb8`](https://stellar.expert/explorer/testnet/tx/8aa33afe9f2237c7ea898b81322c64e6592b425894d868810e9ab6d3e8d4feb8) |
| Refund unshipped | 4 | `fund_deal` | [`f88b6890633c6e4c1fdafab6dfcda9b1c23002a6b12b1e13689c827c29f63f8a`](https://stellar.expert/explorer/testnet/tx/f88b6890633c6e4c1fdafab6dfcda9b1c23002a6b12b1e13689c827c29f63f8a) |
| Refund unshipped | 4 | `refund_unshipped` | [`1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68`](https://stellar.expert/explorer/testnet/tx/1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68) |
| Dispute | 5 | `create_deal` | [`c46f49dd66044cea9cebe2bac4c448026792e39dbf8ed3cfd1e6366934780fa0`](https://stellar.expert/explorer/testnet/tx/c46f49dd66044cea9cebe2bac4c448026792e39dbf8ed3cfd1e6366934780fa0) |
| Dispute | 5 | `fund_deal` | [`f8758be40a61c4f36f4be6e4cf7997d80d72c3c43c4256ebdbcb630e1278b235`](https://stellar.expert/explorer/testnet/tx/f8758be40a61c4f36f4be6e4cf7997d80d72c3c43c4256ebdbcb630e1278b235) |
| Dispute | 5 | `mark_shipped` | [`cbfe2657a9994ebd046b0876c40e8bdae53fe8355e97f01298bb23881e120778`](https://stellar.expert/explorer/testnet/tx/cbfe2657a9994ebd046b0876c40e8bdae53fe8355e97f01298bb23881e120778) |
| Dispute | 5 | `open_dispute` | [`4b616a0017cd5aabd52979a4a18f852afa3566b612652e437e3bebe32f189d32`](https://stellar.expert/explorer/testnet/tx/4b616a0017cd5aabd52979a4a18f852afa3566b612652e437e3bebe32f189d32) |
| Dispute | 5 | `resolve` | [`5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8`](https://stellar.expert/explorer/testnet/tx/5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8) |

## Local setup

Prerequisites, with the versions verified for this submission:

| Tool | Version |
|---|---|
| Rust and Cargo | `1.100.1`, target `wasm32v1-none` |
| `soroban-sdk` | `=30.1.0` pinned in `Cargo.toml` |
| Stellar CLI | `30.1.0` |
| Node.js | `22.23.4` (CI uses Node 22) |
| pnpm | `10.34.5` |
| Python | `3.12.3` (used by the bash scripts to parse JSON) |

Copy the public testnet values and install dependencies:

```bash
cp .env.example .env
pnpm install --frozen-lockfile
pnpm --filter @escrowa/bindings typecheck
pnpm --filter @escrowa/web dev
```

Never commit `.env`. It contains only public testnet values, but local keys and
overrides also live in `.env` files.

Production build and preview:

```bash
pnpm build
pnpm --filter @escrowa/web preview
```

Contract format, lint, tests, and WASM build:

```bash
cargo fmt --all -- --check
cargo clippy --all-targets -- -D warnings
cargo test --all-targets
stellar contract build --manifest-path Cargo.toml --locked
```

The build output is `target/wasm32v1-none/release/escrowa_escrow.wasm` (15,192
bytes optimized, matching the deployed WASM hash).

Run the four-path testnet e2e:

```bash
bash scripts/e2e-testnet.sh
```

The script signs with the CLI identities `e2e-seller`, `e2e-buyer`, and
`e2e-arbiter` from the local Stellar CLI key store. It prints every transaction
hash and exits non-zero on any failed assertion. A full run takes about three
minutes because two paths wait out 60-second windows. The real demo arbiter key
is not on this VPS.

### After a testnet reset

Stellar testnet can be reset without notice. A reset removes deployed contracts
and funded accounts, so the old contract ID and balances stop working. Run the
guarded redeploy script from the repository root:

```bash
bash scripts/deploy-testnet.sh --confirm
```

It builds the WASM, uploads, deploys, initializes with the admin and 100 bps
fee recipient, verifies `get_config`, regenerates
`packages/bindings/src/index.ts`, and prints the new contract ID, WASM hash,
token ID, and transaction hashes. The `--confirm` flag prevents an accidental
redeploy over the live contract. After a reset, also recreate and fund the CLI
identities if needed:

```bash
stellar keys generate e2e-seller --network testnet --fund
stellar keys generate e2e-buyer --network testnet --fund
stellar keys generate e2e-arbiter --network testnet --fund
```

Then update the public IDs in `.env.example`, this README,
`docs/ARCHITECTURE.md`, `docs/DEMO_SCRIPT.md`, and `scripts/README.md`. The
complete runbook is in [scripts/README.md](scripts/README.md).

## Web app

The web app lives in `apps/web` and is built with React 19, Vite 8, TypeScript
5.9, Tailwind CSS 4, `@stellar/stellar-sdk` 17.5.0, and
`@creit.tech/stellar-wallets-kit` 2.8.0. The design system is dark only and
uses the midnight receipts system in [design.md](design.md).

| Route | What it does |
|---|---|
| `/` | Landing page: what Escrowa is, three steps, protections, seeded demo states, and testnet limits. |
| `/create` | Create a deal: title, XLM amount converted to stroops with 7 decimals, ship and confirm windows, optional buyer, and Advanced arbiter defaulting to the demo arbiter. Demo timing presets (1 min, 2 min) sit next to realistic presets (1 day, 7 days). On success, shows the shareable link, copy button, and WhatsApp share link. |
| `/deal/:id` | Deal receipt: terms, status badge, timeline, live countdowns, and only the actions valid for the viewer's role and status, each with a one-line explanation. Disabled actions say why. Expandable Details shows contract ID, deal ID, and tx hashes. |
| `/dashboard` | Selling and Buying tabs use `get_user_deals`. Arbitrating reads `next_id` from `get_config` and scans deals client-side for the connected arbiter. |
| `/demo` | The five seeded demo deals (6 to 10) with state badges, links, and judge instructions to fund deal 10 and try each role. |
| `/help` | Choose any supported Stellar wallet, switch to Testnet, fund with Friendbot, and try each role. |
| `*` | Not-found page with links back to the main routes. |

Deal actions match the contract: fund, mark shipped, confirm delivery, claim
after timeout, refund unshipped, seller cancel, cancel open, open dispute, and
arbiter resolve (`Pay seller` or `Refund buyer`). Primary copy says payment is
held safely; technical details stay in the expandable Details section.

### Wallet help

Escrowa connects through Stellar Wallets Kit 2.8.0. The picker lists every
module shipped in this build:

- **No install or web:** Albedo (opens a popup), xBull web, Cactus Link.
- **Desktop extension or web:** Varial (formerly Freighter), xBull, LOBSTR,
  Hana Wallet, Rabet, Klever Wallet, OneKey Wallet, Bitget Wallet, Scopuly,
  D'CENT Wallet, MetaMask (Snaps), GHOSTSIG, Fordefi.
- **Apps or hardware:** HOT Wallet, Ledger over USB.
- **Optional:** WalletConnect, only when a public Reown project ID is set in
  `VITE_WALLETCONNECT_PROJECT_ID`.

Steps:

1. Pick a wallet on `/help` and install the extension or open the web wallet.
   Albedo needs no install. xBull and Albedo open a popup or new tab, so allow
   popups for the site.
2. Switch the wallet network to **Stellar Testnet** (`Test SDF Network ;
   September 2015`). Testnet is stated in the nav `Testnet` badge, hero trust
   line, Help copy, footer, and deal notices. Where a wallet reports its
   network, Escrowa checks it and warns when it is not Testnet. Every signing
   request also carries the Testnet passphrase and is hard-guarded in code, so
   the app never asks a wallet to sign a mainnet transaction.
3. On `/help`, use Friendbot to fund the connected testnet address, or open
   `https://friendbot.stellar.org/?addr=<your-address>`.
4. Click **Connect wallet**, choose a wallet, and approve. The header shows the
   wallet name, shortened address, network status, a **Switch wallet** control,
   and **Disconnect**. Only the selected wallet id and address are stored in
   `localStorage`; no secrets are stored.

**Varial mobile app:** the in-app browser injects a beacon and user agent but no
extension methods, so the desktop extension cannot work there. Escrowa detects
this context and shows guidance instead of a "not installed" error. Varial
mobile needs WalletConnect, which requires a free public Reown project ID. This
deployment does not have one, so **Varial-mobile connection is blocked on a
Reown project ID**. To unblock it, create a free Reown project, add
`VITE_WALLETCONNECT_PROJECT_ID=<public id>` to Vercel Production and Preview,
and redeploy. Meanwhile, use a desktop browser with the Varial extension, or
try Albedo or xBull inside the mobile browser and allow popups. Trezor is not
shipped because it requires app metadata and contact configuration that this
demo does not supply.

Every escrow error code 1 to 15 maps to a human-readable message, along with
the relevant native XLM token errors, wallet rejection, insufficient balance,
missing trustline, popup blocked, wallet not installed, unsupported method, a
WalletConnect startup failure, and network failures. Transactions show pending,
success, and error states with an explorer link, then refetch the deal.

### Environment variables

All values below are public testnet values. Never add secret keys to a `VITE_*`
variable. Vite reads env files from the repository root, as configured in
`apps/web/vite.config.ts`.

| Variable | Public value |
|---|---|
| `VITE_STELLAR_NETWORK` | `testnet` |
| `VITE_STELLAR_RPC_URL` | `https://soroban-testnet.stellar.org` |
| `VITE_STELLAR_NETWORK_PASSPHRASE` | `Test SDF Network ; September 2015` |
| `VITE_ESCROW_CONTRACT_ID` | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| `VITE_TOKEN_CONTRACT_ID` | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| `VITE_ARBITER_ADDRESS` | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |
| `VITE_EXPLORER_URL` | `https://stellar.expert/explorer/testnet` |
| `VITE_DEMO_DEAL_IDS` | `6,7,8,9,10` |
| `VITE_WALLETCONNECT_PROJECT_ID` | optional, empty by default; public Reown project ID needed only to enable WalletConnect and Varial mobile |

If a required value is missing or invalid, the app renders a configuration
error screen listing the offending variables. `.env.example` also lists the
public CLI values and key names used by the scripts. The current production
deployment has no WalletConnect project ID, so WalletConnect is disabled and
the other 17 wallet modules work without it.

### Vercel deployment

The production site is [https://escrowa-app.vercel.app](https://escrowa-app.vercel.app),
with project `escrowa` in scope `arinzechristian`.

| Setting | Value |
|---|---|
| Root Directory | `apps/web` |
| Framework Preset | Vite |
| Install Command | `pnpm install` |
| Build Command | `pnpm build` |
| Output Directory | `dist` |
| Node.js | `22.x` |

`apps/web/vercel.json` sets the Vite preset, install/build commands, output
directory, and the SPA rewrite `/(.*)` to `/index.html`, so `/deal/:id`,
`/dashboard`, `/demo`, `/help`, and `/create` load on direct visits and refresh.
The web app depends on the workspace package `@escrowa/bindings`, so the build
needs Vercel's "Include files outside the root directory in the Build Step"
setting enabled. All eight required public `VITE_*` variables above are
configured for Production and Preview. `VITE_WALLETCONNECT_PROJECT_ID` is
optional and currently unset. Never add a secret key to Vercel.

Manual production deploy from the repository root:

```bash
vercel deploy --prod --project escrowa
```

If automatic Git deploys are disconnected, reconnect `arinze116/Escrowa` under
**Project Settings -> Git -> Connect Git Repository**, keeping the Root
Directory at `apps/web`.

## Testing and CI

Verified on 2026-12-23. The full test map and manual browser script are in
[docs/TEST_PLAN.md](docs/TEST_PLAN.md).

| Layer | Command | Verified result | What it covers |
|---|---|---|---|
| Contract unit tests | `cargo test --all-targets` | 17 passed, 0 failed | Init, deal creation validation, token movement, happy path, timeout, refund, cancellations, dispute rules, missing-auth rejection for every mutating function, wrong-caller rejection, terminal-state immutability, fee floor rounding, all 8 events, index cap, checked overflow, missing deal/config errors, TTL extension |
| Contract CI checks | `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, `stellar contract build` | Pass | Formatting, lints with warnings denied, and optimized WASM build |
| Web unit tests | `pnpm --filter @escrowa/web test` | 10 files, 108 tests passed | 32-case role and status action matrix, error mapping 1 to 15, XLM/stroops and fee rounding, countdowns and boundaries, create validation, deal normalization, tx history and RPC pagination, config parsing, share links, Stellar Wallets Kit adapter (connect, reject, disconnect, wrong network, sign guard, Varial in-app detection, WalletConnect env gating) |
| Bindings TypeScript check | `pnpm --filter @escrowa/bindings typecheck` and `build` | Pass | Generated bindings compile under TypeScript |
| Web lint, typecheck, build | `pnpm --filter @escrowa/web lint`, `typecheck`, `pnpm build` | Pass | ESLint, `tsc --noEmit`, and Vite production build |
| Testnet e2e | `bash scripts/e2e-testnet.sh` | 4 paths, 21/21 assertions passed (2026-12-21) | Happy path, timeout claim, refund unshipped, and dispute resolve with exact XLM balance deltas and zero contract-balance delta |

`.github/workflows/contract-ci.yml` runs two jobs on every push and pull
request:

1. **Contract checks:** `cargo fmt --all -- --check`, `cargo clippy --all-targets
   -- -D warnings`, `cargo test --all-targets`, `bash -n scripts/*.sh`, and
   `stellar contract build` with Stellar CLI 30.1.0.
2. **Web checks:** pnpm 10.34.5 and Node 22, `pnpm install --frozen-lockfile`,
   bindings build and typecheck, web lint, typecheck, Vitest, and the production
   build with the public testnet `VITE_*` values.

### Screenshot QA

The M7 visual QA set is under
`docs/design-references/screenshots/m7/`. Landing is captured at 360, 768,
1280, and 1440 px; `create`, `deal9`, `deal10`, `dashboard`, `demo`, and `help`
are captured at 360 and 1280 px; the real Stellar Wallets Kit picker and the
simulated Varial in-app guidance state are captured at 360 and 1280 px.
Checks recorded in `docs/TEST_PLAN.md` and `design.md` cover zero horizontal
overflow at 360 px, no top testnet banner, an unclipped Connect button, balanced
headlines, the first mobile viewport icon count, WCAG AA contrast, visible
focus rings, 44 px mobile tap targets, dock clearance, `prefers-reduced-motion`,
and keyboard navigation. Headless Chromium cannot approve wallet prompts, so
live signing in a real wallet remains a manual browser check.

## Security model and honest limitations

**Contract guarantees**

- Every mutating entry point authenticates its actor with Soroban
  `require_auth`. Separate tests reject missing authorization on every mutating
  function and reject an outsider trying to satisfy a seller, buyer, or arbiter
  role.
- Every transition checks the current status. Terminal states (`Released`,
  `Refunded`, `Resolved`, `Cancelled`) are immutable, and no double release is
  possible.
- No admin function can move user funds. The admin only initializes the
  contract; the fee is fixed at 100 bps at `init` and snapshotted into each
  deal. There is no `set_fee` function.
- Fee multiplication and payout math use checked arithmetic. The contract
  payment balance returns to zero after every terminal flow, verified locally
  and on testnet.

**Limitations**

- **Testnet only.** No real money, no mainnet deployment, and testnet resets can
  wipe contracts and accounts.
- **Trusted arbiter.** Each deal names one arbiter who can pay the seller or
  refund the buyer. There is no multi-sig, no decentralized arbiter
  marketplace, and no arbiter-timeout fallback (PRD stretch item C14). If the
  arbiter does not act, a disputed deal stays `Disputed`.
- **Token risk.** `create_deal` accepts a SEP-41 token address. Arbitrary token
  contracts can behave unexpectedly; the demo uses the native XLM Stellar Asset
  Contract.
- **No backend indexer.** The Arbitrating dashboard reads `next_id` and scans
  deals client-side, which is fine at testnet scale but not a production
  design. Per-address `UserDeals` lists are capped at 200 entries.
- **Wallet scope.** Stellar Wallets Kit 2.8.0 ships 17 wallet modules: Albedo,
  Varial, Fordefi, Rabet, xBull, LOBSTR, Hana Wallet, Klever Wallet, OneKey
  Wallet, Bitget Wallet, Cactus Link, D'CENT Wallet, Scopuly, MetaMask,
  GHOSTSIG, HOT Wallet, and Ledger. WalletConnect is implemented but disabled
  unless `VITE_WALLETCONNECT_PROJECT_ID` is set, so **Varial mobile is blocked
  on a Reown project ID**. Trezor is omitted. Live signing in a real wallet is
  manual and not covered by headless browser tests.
- **Bundle size.** The main JavaScript bundle is about 433 kB minified (about
  129 kB gzip). Stellar Wallets Kit modules are lazy loaded in separate chunks
  (HOT Wallet 278 kB, SDK 72 kB, Ledger 51 kB, WalletConnect 365 kB only when
  enabled), so the landing page does not download wallet code until Connect is
  clicked. Vite emits a chunk-size warning for some lazy chunks; the build
  still succeeds.
- **Dark only.** The Milestone 4 design removes the light theme and theme
  toggle. A retired `escrowa-theme` localStorage value is cleared gracefully.

## PRD decisions and deviations

### Decisions (PRD Section 15)

- **Windows:** 60 seconds minimum to 30 days maximum for both ship and confirm
  windows. The create form marks 1-minute and 2-minute presets as Demo timing
  and offers 1-day and 7-day realistic presets.
- **Fee:** 100 bps fixed at initialization. No `set_fee`; the fee is snapshotted
  per deal.
- **Token:** native XLM Stellar Asset Contract on testnet. No trustlines are
  needed.
- **Frontend:** React 19, Vite 8, TypeScript 5.9, Tailwind CSS 4, generated
  bindings, `@stellar/stellar-sdk` 17.5.0, and
  `@creit.tech/stellar-wallets-kit` 2.8.0.
- **Theme:** dark only midnight receipts system (`#040506` canvas) with no
  theme toggle, no light sections, and functional icons only.
- **Arbitrating dashboard:** read `next_id` from `get_config` and scan
  client-side; no backend indexer.
- **Indexing:** persistent `UserDeals(address)` list capped at 200 entries per
  address.
- **Arbiter timeout split:** not implemented (stretch item C14).

### Deviations from the PRD

- `open_dispute` takes an explicit `caller: Address` argument because Soroban
  has no implicit message sender. The contract authenticates the supplied
  address and checks that it is the buyer or seller.
- `title_hash` is omitted as permitted by PRD Section 7.2; the short on-chain
  `title` is kept and limited to 80 bytes.
- `get_deal` and `get_config` return contract errors (`DealNotFound`,
  `NotInitialized`) instead of panicking.
- `set_fee` is not implemented; the fee stays 100 bps from `init` by owner
  decision.
- Wallet integration uses `@creit.tech/stellar-wallets-kit` 2.8.0 so any
  supported Stellar wallet can connect and sign, replacing the earlier
  Varial-only `@stellar/varial-sdk` integration. WalletConnect is gated on an
  owner-supplied public Reown project ID because the demo has none; Trezor is
  omitted because it requires app metadata and contact configuration.
- Arbitrating scans deals client-side instead of using an indexer (PRD Section
  15 allowed choosing the indexing approach).
- A fifth demo deal, deal 10 `Demo Open - anyone can fund`, was added with no
  preassigned buyer.
- The PRD W8 persistent top testnet banner strip was removed in the final M6
  design pass by owner instruction. Testnet honesty remains in the nav badge,
  hero trust line, Help copy, footer, and deal notices.
- `scripts/deploy-testnet.sh` requires `--confirm` before uploading, deploying,
  or overwriting the generated bindings client.
- `stellar contract bindings typescript` is marked deprecated in Stellar CLI
  30.1.0 in favour of the JavaScript SDK CLI, but it still generates the client
  in `packages/bindings`.

## Future work

- Seller and buyer reputation and ratings.
- Decentralized arbiter marketplace, multi-sig arbitration, and an
  arbiter-timeout 50/50 split.
- Milestone payments and partial refunds.
- A backend indexer for large deal volumes and production-scale dashboards.
- WalletConnect and Varial mobile once a Reown project ID is configured,
  plus Trezor and local on/off-ramps.
- Mainnet deployment after the hackathon, with an external security review.

## Hackathon statement

Built during the Stellar Hacks: Full Orbit window (December 14 to December 29,
2026, 20:00 UTC). Milestones 1 to 4 are complete: the Rust Soroban contract
and tests, testnet deployment with a four-path e2e suite, the web app with
generated bindings and wallet transaction flow, the dark-only UI redesign, and
the final M6 editorial design pass, and multi-wallet support through Stellar
Wallets Kit. Milestone 5, the demo video and DoraHacks submission, is in
progress. Target
submit: 2026-12-28. Hard deadline: 2026-12-29 20:00 UTC. The demo video is
recording in progress; its URL will be added here and in
[docs/SUBMISSION.md](docs/SUBMISSION.md) once uploaded.

## Licence

MIT. See [LICENSE](LICENSE).
