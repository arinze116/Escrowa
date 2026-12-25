# Escrowa

**Pay when it lands.** Payment protection for deals closed in DMs.

[![CI](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml/badge.svg)](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml)

[![Escrowa landing page: payment held safely until you confirm delivery](docs/design-references/screenshots/m7/landing-1280.png)](https://escrowa-app.vercel.app)

**In short:** one question, asked of a real sale in a WhatsApp or Instagram DM:
who holds the money between payment and delivery? Today the buyer transfers
first and hopes. Escrowa answers it with a Soroban contract on Stellar: the
seller creates a deal link, the buyer pays into the contract, and the payment
is held safely until the buyer confirms delivery, a window expires, or a named
arbiter resolves a dispute. Stellar and Soroban are the Stellar Development
Foundation's; Escrowa is the contract, the web app, the generated bindings, the
tests and the seeded deals around them. There is no backend and no custodial
wallet.

**Site:** https://escrowa-app.vercel.app (Stellar testnet only, test XLM, no
real money, no mainnet deployment)

**Watch:** [demo video, 2 minutes 16 seconds](https://escrowa-app.vercel.app/escrowa-demo.mp4).
A fresh 5 XLM deal, number 20, goes create, fund, ship, confirm, released in
Varial on testnet, including what the arbiter does and does not do. Captions
are burned in and also in [docs/demo/captions.srt](docs/demo/captions.srt).

**Try it first (no install):** open [the demo deals](https://escrowa-app.vercel.app/demo).
Deals 14 to 18 sit in five states, `Open`, `Funded`, `Shipped`, `Disputed`, and
`Open` with no preassigned buyer. Then open
[deal 18](https://escrowa-app.vercel.app/deal/18), connect any supported
Stellar wallet on testnet, and fund its 5 XLM: the status moves to payment
held, the timeline moves, and the success state links to the transaction on
Stellar Expert. No test XLM? [Help](https://escrowa-app.vercel.app/help)
links Friendbot and every supported wallet. Albedo works in the browser with
no install.

**Also try:** [create your own deal](https://escrowa-app.vercel.app/create),
copy the shareable link or send it by WhatsApp, and open it as the buyer. The
deal page shows each role only the actions the contract allows from that
state, and disabled actions say why.

**What it does**, each item checkable from this repository or the live site:

1. Holds payment in contract state, not in a person's wallet: 8 states, 4 of
   them terminal, no function moves a deal out of a terminal state
   ([state table](#approach), [contract tests](#results)).
2. Pays out by one rule: `fee = floor(amount * 100 / 10_000)`, seller gets the
   rest, fee only when the seller is paid, buyer refunds return 100% with no
   fee. Verified with exact balance deltas on testnet, 21 of 21 e2e
   assertions ([sample transactions](#sample-testnet-transactions)).
3. Covers the four ways a sale ends: confirm delivery, seller claims after
   the confirm window, buyer refunds after the ship window, arbiter resolves
   a dispute. All four ran on testnet on 2026-12-21
   ([evidence](docs/evidence/E2E_TESTNET.md)).
4. Connects 17 Stellar wallets through Stellar Wallets Kit 2.8.0, testnet
   only, with a hard guard that refuses to ask a wallet to sign unless the
   network passphrase is the testnet passphrase ([wallets](#wallets)).
5. Reads and writes with no backend: the browser reads deal state from
   Soroban RPC and signs through the user's wallet, so nothing here can move
   funds on its own ([architecture](#architecture)).

**Pitch:** Escrowa is payment protection for deals closed in DMs. The buyer
stops hoping, the seller ships against committed payment, and neither side
has to trust the other with the money first. Pay when it lands.

```text
Deal 14   Open       5 XLM, reserved for the seeded buyer
Deal 15   Funded     5 XLM held by the contract, seller has not shipped
Deal 16   Shipped    5 XLM held, buyer confirm window running
Deal 17   Disputed   5 XLM held, waiting on the named arbiter
Deal 18   Open       5 XLM, no buyer yet, anyone on testnet can fund it
Contract balance for deals 15, 16 and 17: 15 XLM. Open deals 14 and 18 hold 0.
```

### For judges: one screen

|  |  |
|---|---|
| **What** | Escrowa holds a DM sale's payment in a Soroban contract until delivery is confirmed, a window expires, or a named arbiter decides. Seller creates a link, buyer funds it, contract holds it. No backend, no custodial wallet. |
| **Contract** | Rust Soroban, 8 states, 4 terminal, `require_auth` on every mutating function, checked arithmetic, one event per transition, fee fixed at 100 bps at `init` and snapshotted per deal, no `set_fee`, no admin function that can move user funds. 17 unit tests ([results](#results)). |
| **On testnet** | Deployed contract [`CCL5QMMG...NB3G4QYV`](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV), WASM 15,192 bytes, native XLM asset contract so no trustlines. Four-path e2e passed 21 of 21 assertions with exact balance deltas ([transactions](#sample-testnet-transactions)). |
| **Seeded deals** | Deals 14 to 18, 5 XLM each, 30-day windows: `Open`, `Funded`, `Shipped`, `Disputed`, `Open` with no buyer. Deal 17 stays `Disputed` for the demo arbiter. Deal 18 is open for a judge to fund ([deals](#seeded-demo-deals)). |
| **Wallets** | 17 modules through Stellar Wallets Kit 2.8.0: Albedo, Varial, Fordefi, Rabet, xBull, LOBSTR, Hana, Klever, OneKey, Bitget, Cactus Link, D'CENT, Scopuly, MetaMask, GHOSTSIG, HOT, Ledger. Testnet passphrase hard-guarded before every signature. Varial inside its mobile app is blocked on a free public Reown project ID, stated in [limitations](#limitations) |
| **Web** | React 19, Vite 8, TypeScript 5.9, Tailwind CSS 4, generated bindings. 108 web tests in 10 files, including a 32-case role and status action matrix and error mapping for contract errors 1 to 15. True laptop layout at 1280 and 1440, separate phone layout at 360, screenshot QA in `docs/design-references/screenshots/m7/` |
| **Stellar-specific** | Soroban authentication, persistent storage and TTL extension, contract events, native XLM Stellar Asset Contract, generated TypeScript bindings, Friendbot-funded judge path, every transition visible on Stellar Expert |
| **Watch** | [Demo video, 2 minutes 16 seconds](https://escrowa-app.vercel.app/escrowa-demo.mp4): fresh deal 20 created, funded, shipped, confirmed and released in Varial on testnet, arbiter role explained, Stellar Expert proof and seeded deals shown. Deal 18 was not funded in the recording and stays open for judges |
| **Check it** | Without trusting us: contract and deployment transactions on Stellar Expert, seeded deal transactions, sample e2e transactions, test commands with expected counts, negative tests that must fail ([how](#check-it-without-trusting-us)) |
| **Try** | No install: [demo deals](https://escrowa-app.vercel.app/demo), then fund [deal 18](https://escrowa-app.vercel.app/deal/18) with a testnet wallet, Albedo needs no install. Locally: `pnpm install --frozen-lockfile` and `pnpm --filter @escrowa/web dev` ([setup](#how-to-run-build-and-test)) |

The rest of this README is the full account: problem, approach, results,
deployment, architecture, build, security assumptions, limitations and
declaration.

## The problem

Plenty of buying and selling in Nigeria and beyond closes in WhatsApp and
Instagram DMs. There is no checkout, no platform holding the money, and no
chargeback. The buyer transfers first and hopes the item ships. The seller
ships first and hopes the buyer pays. Whoever moves first carries all the
risk, and one bad sale ends the relationship and the referral chain behind it.

Existing answers do not fit this sale. A marketplace takes the seller out of
the DM where their customers already are. A custodial escrow account asks
both sides to trust a person or a company with the money instead. Escrowa
keeps the sale in the DM, as a link, and moves the trust into contract state
both sides can read.

## Approach

1. **Create** (`create_deal`): the seller sets title, amount, ship window,
   confirm window, optional buyer, and an arbiter. Windows run 60 seconds to
   30 days, so a demo can use 1 or 2 minutes and a real sale can use 1 or 7
   days. The web app returns a shareable link with copy and WhatsApp share.
2. **Fund** (`fund_deal`): the buyer pays the native XLM asset contract into
   the escrow contract. From here the seller can see payment is committed
   before shipping, and the buyer knows the seller cannot take it early.
3. **Ship** (`mark_shipped`): the seller marks the item shipped and the
   confirm window starts.
4. **End**, one of four ways: the buyer confirms and the contract pays the
   seller 99% and the fee recipient 1% in one transaction
   (`confirm_delivery`); the confirm window expires and the seller claims the
   same split (`claim_after_timeout`); the ship window expires unshipped and
   the buyer refunds 100% (`refund_unshipped`, or `seller_cancel` any time
   while funded); either side disputes and the named arbiter pays the seller
   or refunds the buyer (`open_dispute`, `resolve`). An unfunded deal can be
   cancelled (`cancel_open`) and no funds move.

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

Why Stellar and Soroban, in one line each: settlement fast and cheap enough
for small orders; the native XLM asset contract means judges need no
trustlines or custom token; Soroban authentication, persistent storage and
events fit explicit roles and terminal states; generated TypeScript bindings
keep browser transactions aligned with the Rust API; testnet plus Friendbot
lets a judge run every path with no real money.

Everything was built during the Stellar Hacks: Full Orbit window; see the
[declaration](#declaration).

## Results

Verified 2026-12-23, CI green on every push. The full test map is
[docs/TEST_PLAN.md](docs/TEST_PLAN.md).

| Layer | Command | Result | What it covers |
|---|---|---|---|
| Contract unit tests | `cargo test --all-targets` | 17 passed, 0 failed | Init, creation validation, token movement, happy path, timeout, refund, cancellations, dispute rules, missing-auth rejection for every mutating function, wrong-caller rejection, terminal-state immutability, fee floor rounding, all 8 events, index cap, checked overflow, missing deal and config errors, TTL extension |
| Web unit tests | `pnpm --filter @escrowa/web test` | 10 files, 108 passed | 32-case role and status action matrix, error mapping 1 to 15, XLM and stroops conversion, fee rounding, countdown boundaries, create validation, deal normalization, transaction history and RPC pagination, config parsing, share links, wallet adapter: connect, reject, disconnect, wrong network, sign guard, Varial in-app detection, WalletConnect env gating |
| Testnet e2e | `bash scripts/e2e-testnet.sh` | 4 paths, 21 of 21 assertions, 2026-12-21 | Happy path, timeout claim, refund unshipped, dispute resolve, exact XLM balance deltas, zero contract-balance delta at the end |
| Contract CI | `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, `stellar contract build` | Pass | Formatting, lints with warnings denied, optimized WASM build |
| Web CI | bindings build and typecheck, web lint, typecheck, Vitest, production build | Pass | Generated bindings compile, ESLint, `tsc --noEmit`, Vite build with public testnet values |

The negative cases matter as much as the passes. Contract tests reject a
missing authorization on every mutating function, reject an outsider trying
to act as seller, buyer or arbiter, and reject every transition out of a
terminal state, so a double release is not a matter of trusting the UI.
Wallet tests reject signing when the network passphrase is not the testnet
passphrase. Screenshot QA at 360, 768, 1280 and 1440 px covers zero
horizontal overflow at 360, balanced headlines, 44 px tap targets, dock
clearance, visible focus, `prefers-reduced-motion` and keyboard navigation,
in `docs/design-references/screenshots/m7/`. Headless Chromium cannot approve
wallet prompts, so live signing in a real wallet stays a manual check, and
the demo recording is that check.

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

| Step | Transaction |
|---|---|
| Upload WASM | [`7830dd4a...922e85`](https://stellar.expert/explorer/testnet/tx/7830dd4a24645e79cdce9d0a9173c6d563ac4f5a8996f9741fbea137b4922e85) |
| Deploy contract | [`9444e8d5...a7f05ef`](https://stellar.expert/explorer/testnet/tx/9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef) |
| Init `(admin, 100 bps, fee_recipient)` | [`45799c9d...06eb`](https://stellar.expert/explorer/testnet/tx/45799c9ddbd08cdac8f24ac66867d1d2704840628d3a668ac5d64aad8a7c06eb) |

All addresses above are public testnet values. Signing keys, seed phrases and
`.env` files never enter the repository.

## Seeded demo deals

Five deals, seller `e2e-seller`, the real demo arbiter, 5 XLM
(`50,000,000` stroops) each, 30-day ship and confirm windows. Deals 14 to 17
have `e2e-buyer` preassigned. Deal 18 has no preassigned buyer, so any
testnet wallet can fund it.

| Deal | State | Title | Buyer | Key transaction |
|---:|---|---|---|---|
| 14 | `Open` | Demo Open - Handmade leather bag | `e2e-buyer` | [create](https://stellar.expert/explorer/testnet/tx/e2c92d3a95330d224aafe2237c8930593f126b9292555a44bdd79e06dc193d57) |
| 15 | `Funded` | Demo Funded - Limited sneaker drop | `e2e-buyer` | [fund](https://stellar.expert/explorer/testnet/tx/389d367767c26e874be8b488ef182df21099b42b96994baa293a9b7a655905bd) |
| 16 | `Shipped` | Demo Shipped - Custom denim jacket | `e2e-buyer` | [ship](https://stellar.expert/explorer/testnet/tx/41852761ae5553c7468064c3384ee94e3ff3b5039d5e2f095734aa840540333c) |
| 17 | `Disputed` | Demo Disputed - Vintage watch | `e2e-buyer` | [open dispute](https://stellar.expert/explorer/testnet/tx/0fe33058b145bb8d4c4d563655ab63f850a9ca8bfdd71fdc12bbb40b4f1901fd) |
| 18 | `Open` | Demo Open - anyone can fund | none | [create](https://stellar.expert/explorer/testnet/tx/bf0ac4b6ef9d144cec53faaff6ade98e1a77b72b0223038393dcba0e440826c7) |

The contract holds 15 XLM for deals 15, 16 and 17; the Open deals 14 and 18 hold
0. Deal 17 is left `Disputed` for the real demo arbiter; do not resolve it from
scripts or tests. This set was reseeded on 2026-12-24 after the previous
anyone-can-fund deal was funded during the owner's manual Varial test; the old
deals 6 to 10 remain on chain but are no longer the demo set. Deal 11 is a
cancelled UI smoke-test deal and deal 13 is the owner's completed manual
Varial practice deal, neither part of the demo set.

## Sample testnet transactions

The four-path e2e run on 2026-12-21 passed 21 of 21 assertions. Full hashes
and balance deltas are in
[docs/evidence/E2E_TESTNET.md](docs/evidence/E2E_TESTNET.md).

| Flow | Deal | Final step | Transaction |
|---|---:|---|---|
| Happy path | 2 | `confirm_delivery` | [`a927ac8e...cf0e6`](https://stellar.expert/explorer/testnet/tx/a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6) |
| Timeout claim | 3 | `claim_after_timeout` | [`b3647ba1...bb`](https://stellar.expert/explorer/testnet/tx/b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb) |
| Refund unshipped | 4 | `refund_unshipped` | [`1c2094ac...a4bd68`](https://stellar.expert/explorer/testnet/tx/1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68) |
| Dispute | 5 | `resolve` | [`5f0a6bfd...139c8`](https://stellar.expert/explorer/testnet/tx/5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8) |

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

- **Reads:** `get_deal`, `get_user_deals`, `get_config` and contract events
  over Soroban RPC. The Arbitrating dashboard reads `next_id` from
  `get_config` and scans deals client-side; there is no indexer, which is
  fine at testnet scale and stated in [limitations](#limitations).
- **Writes:** the app builds and simulates a transaction with the generated
  bindings and `@stellar/stellar-sdk`, asks the wallet to sign it, submits
  it to RPC, polls for the result, shows pending, success or error with an
  explorer link, then refetches the deal.
- **Contract:** holds funds, enforces the state machine, authenticates every
  actor, emits one event per transition. Status is written before transfer,
  arithmetic is checked, and no admin function can move user funds.
- **Beside a custodial escrow:** a custodial service holds the money in its
  own account and both sides trust its operator and its database. Escrowa's
  holding state is contract storage anyone can read, and the release rules
  are the same code for every deal. Beside a marketplace checkout, Escrowa
  does less on purpose: no listings, no payments platform, one link that
  works inside the DM where the sale already happened.

```text
contracts/escrow/   Rust Soroban contract and 17 unit tests
apps/web/           Vite, React, TypeScript, Tailwind web app, 108 unit tests
packages/bindings/  Generated TypeScript bindings for the testnet contract
scripts/            Testnet e2e, demo seeding, guarded redeploy
docs/               PRD, architecture, test plan, demo script, evidence
.github/workflows/  CI, contract and web jobs on every push and pull request
design.md           Midnight receipts design system, final pass
```

Routes: `/` landing, `/create` create a deal with share and WhatsApp links,
`/deal/:id` receipt with status, timeline, countdowns and role actions,
`/dashboard` Selling, Buying and Arbitrating tabs, `/demo` the five seeded
deals, `/help` wallet choice, testnet switch and Friendbot, and a not-found
page. Primary copy says payment is held safely; contract IDs and transaction
hashes stay in an expandable Details section.

## Wallets

Escrowa connects through Stellar Wallets Kit 2.8.0, lazy-loaded so the
landing page downloads no wallet code until Connect is clicked. The picker
lists every module shipped in this build: Albedo, Varial (formerly
Freighter), Fordefi, Rabet, xBull, LOBSTR, Hana Wallet, Klever Wallet, OneKey
Wallet, Bitget Wallet, Cactus Link, D'CENT Wallet, Scopuly, MetaMask
(Snaps), GHOSTSIG, HOT Wallet and Ledger over USB. Albedo needs no install
and opens a popup, so allow popups for the site.

Switch the wallet to **Stellar Testnet** (`Test SDF Network ; September
2015`). Where a wallet reports its network, Escrowa checks it and warns when
it is not testnet. Every signing request carries the testnet passphrase and
is hard-guarded in code, so the app never asks a wallet to sign a mainnet
transaction. Only the selected wallet id and address are stored in
`localStorage`; no secrets are stored. Contract errors 1 to 15, wallet
rejection, insufficient balance, popup blocked, wallet not installed and
network failures each map to a plain message with a retry path.

**Varial mobile app:** its in-app browser injects a beacon and user agent but
no extension methods, so the desktop extension cannot work there. Escrowa
detects that context and shows guidance instead of a "not installed" error.
Varial mobile connects over WalletConnect, which needs a free public Reown
project ID this deployment does not have, so that one path is blocked, see
[limitations](#limitations). Desktop Varial works, and Albedo or xBull work
in a mobile browser. Trezor is not shipped; it needs app metadata and
contact configuration this demo does not supply.

## How to run, build and test

Versions verified for this submission: Rust and Cargo `1.100.1` with target
`wasm32v1-none`, `soroban-sdk` `=30.1.0` pinned, Stellar CLI `30.1.0`,
Node.js `22.23.4` (CI uses Node 22), pnpm `10.34.5`, Python `3.12.3` for the
bash scripts.

```bash
cp .env.example .env          # public testnet values only, never commit .env
pnpm install --frozen-lockfile
pnpm --filter @escrowa/bindings typecheck
pnpm --filter @escrowa/web dev
```

```bash
cargo fmt --all -- --check
cargo clippy --all-targets -- -D warnings
cargo test --all-targets      # 17 passed
stellar contract build --manifest-path Cargo.toml --locked
pnpm --filter @escrowa/web test   # 10 files, 108 passed
pnpm build
```

The WASM build output is
`target/wasm32v1-none/release/escrowa_escrow.wasm`, 15,192 bytes optimized,
matching the deployed WASM hash above.

```bash
bash scripts/e2e-testnet.sh   # 4 paths, 21 of 21 assertions, about 3 minutes
```

The e2e signs with the CLI identities `e2e-seller`, `e2e-buyer` and
`e2e-arbiter` from the local Stellar CLI key store, prints every transaction
hash, and exits non-zero on any failed assertion. Two paths wait out
60-second windows. The real demo arbiter key is not in this repository or on
the build server.

Stellar testnet can be reset without notice, which removes deployed
contracts and funded accounts. The guarded redeploy rebuilds, uploads,
deploys, initializes at 100 bps, verifies `get_config`, regenerates the
bindings and prints the new IDs; `--confirm` prevents an accidental redeploy
over the live contract:

```bash
bash scripts/deploy-testnet.sh --confirm
```

Then update the public IDs in `.env.example`, this README,
`docs/ARCHITECTURE.md`, `docs/DEMO_SCRIPT.md` and `scripts/README.md`. The
full runbook is [scripts/README.md](scripts/README.md).

Environment variables are all public testnet values; never add a secret key
to a `VITE_*` variable. `.env.example` is the list, including the optional
`VITE_WALLETCONNECT_PROJECT_ID`, empty by default. If a required value is
missing or invalid, the app renders a configuration error naming the
offending variables. Production is Vercel project `escrowa`, root directory
`apps/web`, Vite preset, `pnpm install`, `pnpm build`, output `dist`, Node
22.x, SPA rewrite in `apps/web/vercel.json` so `/deal/:id` and the other
routes load on direct visits.

## Demo

[![Watch the Escrowa demo](docs/demo/escrowa-thumbnail.jpg)](https://escrowa-app.vercel.app/escrowa-demo.mp4)

[Watch the demo video](https://escrowa-app.vercel.app/escrowa-demo.mp4), 2 minutes 16 seconds,
recorded 2026-12-24 in Chrome with the Varial desktop extension on Stellar
testnet. A fresh deal, number 20, "Leather bag- lagos deal", 5 XLM, ship and
confirm windows 1 day each, runs the full journey: seller creates it, buyer
funds it from a second wallet, the contract holds the payment, seller marks
shipped, buyer confirms delivery, and the contract pays 4.95 XLM to the
seller and 0.05 XLM, the 1% fee. It also explains the arbiter: named in the
deal up front, decides disputes only, never holds the money, and the contract
still moves the funds. Deal 18 was not funded in the recording, so it stays
open for judges, and deal 17 stays disputed. Captions are burned in and
saved as [docs/demo/captions.srt](docs/demo/captions.srt). The recording
script is [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

The same journey by hand: [demo deals](https://escrowa-app.vercel.app/demo),
fund [deal 18](https://escrowa-app.vercel.app/deal/18), then create a fresh
deal with 1-minute demo windows to walk fund, ship and confirm end to end.

Phone layout: [landing-360.png](docs/design-references/screenshots/m7/landing-360.png).
Wallet picker: [360](docs/design-references/screenshots/m7/wallet-picker-360.png)
and [1280](docs/design-references/screenshots/m7/wallet-picker-1280.png).
Varial in-app guidance:
[varial-inapp-guidance-360.png](docs/design-references/screenshots/m7/varial-inapp-guidance-360.png).

## Check it without trusting us

1. **The contract.** Open the
   [contract on Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV):
   WASM hash, deployment transactions and invocations are public. The upload,
   deploy and init transactions are tabled under
   [contract deployment](#contract-deployment).
2. **The deals.** Deals 14 to 18 on the
   [demo page](https://escrowa-app.vercel.app/demo) read live from Soroban
   RPC, and each seeded deal's key transaction is linked under
   [seeded demo deals](#seeded-demo-deals). Fund deal 18 and the state change
   and transaction are yours to inspect.
3. **The money paths.** The four e2e flows and their final transactions are
   under [sample testnet transactions](#sample-testnet-transactions), with
   full hashes and exact balance deltas in
   [docs/evidence/E2E_TESTNET.md](docs/evidence/E2E_TESTNET.md). Rerun them
   with `bash scripts/e2e-testnet.sh`; any failed assertion exits non-zero.
4. **The tests that must fail.** `cargo test --all-targets` includes missing
   authorization on every mutating function, wrong-caller rejection and
   terminal-state immutability. `pnpm --filter @escrowa/web test` includes
   the sign guard refusing a non-testnet passphrase. If those passed by
   accident, the counts would still say 17 and 108, so read the test names.

## Security assumptions

What a held payment rests on:

- **The contract code as deployed.** The WASM hash above is the code holding
  the funds. `require_auth` authenticates seller, buyer and arbiter on every
  mutating call, status is checked before every transition and written
  before transfer, and fee math is checked arithmetic. A bug in that code is
  a bug in the escrow; the tests and e2e are evidence, not a formal proof,
  and there has been no external security review.
- **The named arbiter.** In a dispute, one address decides seller or buyer.
  That is a person both sides agreed to at creation, not a decentralized
  process. If the arbiter never acts, a disputed deal stays `Disputed`;
  there is no arbiter-timeout fallback.
- **The token contract.** `create_deal` accepts a SEP-41 token address, and
  an arbitrary token can behave unexpectedly. The demo uses the native XLM
  Stellar Asset Contract, whose address is tabled above.
- **The RPC endpoint for reads.** The browser trusts Soroban RPC answers for
  display; a lying endpoint could show a wrong status, but it cannot sign,
  and every write is a wallet-signed transaction whose result is checkable on
  Stellar Expert.
- **Testnet itself.** Test XLM has no value, accounts and contracts can be
  wiped by a testnet reset, and Friendbot funding is a testnet faucet. Nothing
  here is a mainnet claim.

## Limitations

- **Testnet only.** No real money, no mainnet deployment, resets can wipe
  contracts and accounts. The guarded redeploy script is the recovery path.
- **Trusted arbiter per deal.** No multi-sig, no arbiter marketplace, no
  arbiter-timeout split. A silent arbiter leaves a disputed deal disputed.
- **Varial mobile blocked on a Reown project ID.** WalletConnect is
  implemented and gated on `VITE_WALLETCONNECT_PROJECT_ID`; this deployment
  has none, so connecting inside the Varial mobile app does not work yet.
  The other 17 wallet modules work without it. Trezor is omitted.
- **No backend indexer.** The Arbitrating dashboard scans deals client-side
  from `next_id`, and per-address deal lists cap at 200 entries. Fine at
  testnet scale, not a production design.
- **Bundle size.** Main JavaScript about 433 kB minified, about 129 kB gzip.
  Wallet modules are lazy chunks, so the landing page does not download
  wallet code until Connect is clicked. Vite warns on some lazy chunk sizes;
  the build succeeds.
- **Dark only.** No light theme or theme toggle, by design decision.
- **Manual wallet check.** Headless tests cannot approve wallet prompts.
  Varial desktop live signing was verified by hand on 2026-12-24: the owner
  created, funded, shipped and confirmed practice deal 13 to `Released`.
  Other wallet modules are covered by mocked adapter tests, not by hand, and
  xBull desktop connection failed once in a real browser that day.

Decisions and deviations from the PRD, kept short: 60-second minimum windows
for demos; fee fixed at 100 bps with no `set_fee`; native XLM instead of a
custom token; `open_dispute` takes an explicit `caller` because Soroban has
no implicit sender; `title_hash` omitted as the PRD permits, on-chain title
capped at 80 bytes; getters return contract errors instead of panicking;
client-side arbitrating scan instead of an indexer; an anyone-can-fund
seeded deal with no preassigned buyer; the PRD's persistent top testnet
banner removed by owner instruction, with testnet stated in the nav badge, hero trust line, Help,
footer and deal notices. The PRD is [docs/PRD.md](docs/PRD.md).

Future work, in the order it would matter: arbiter timeout and multi-sig
arbitration, milestone payments and partial refunds, a backend indexer,
WalletConnect with a Reown ID and Trezor, reputation for sellers and buyers,
and mainnet only after an external security review.

## Declaration

Built during the Stellar Hacks: Full Orbit window, 2026-12-14 to 2026-12-29
20:00 UTC. The contract, testnet deployment, four-path e2e, web app,
generated bindings, wallet integration, design passes and this README were
produced in that window at Christian Arinze's direction, with AI coding
assistance (DeepSeek through Codex on his server) and independent audit
passes against the PRD before each milestone was accepted. Stellar, Soroban,
the native XLM asset contract, Stellar Wallets Kit and the wallet software
are their respective projects' work, used as libraries and infrastructure,
not claimed as ours. The demo video was recorded and approved on 2026-12-24
and is in [docs/demo/escrowa-demo.mp4](https://escrowa-app.vercel.app/escrowa-demo.mp4); the
DoraHacks submission is in progress, target submit 2026-12-28.

## Team

Christian Arinze, product direction, design decisions, wallet testing and
submission. Build and audit assistance as declared above.

## Licence

MIT. See [LICENSE](LICENSE).
