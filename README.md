# Escrowa

[![Contract CI](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml/badge.svg)](https://github.com/arinze116/Escrowa/actions/workflows/contract-ci.yml)

Escrowa is a testnet-only escrow product for social-commerce sellers: a Soroban
contract on Stellar that holds a buyer's payment until delivery is confirmed,
a timeout expires, or an arbiter resolves a dispute.

> **Testnet only.** This repository does not imply real money or a production
> deployment.

## Milestone 2 status

- Contract: **live on Stellar testnet** at
  `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV`
- WASM hash: `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce`
  (15,192 bytes optimized)
- Demo token: native XLM Stellar Asset Contract (SAC)
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`; no trustlines
  are needed
- TypeScript bindings: generated in `packages/bindings/`
- Testnet e2e: **4 paths, 21/21 assertions passed**; see
  `docs/evidence/E2E_TESTNET.md`
- Seeded demo deals: IDs **6 (Open), 7 (Funded), 8 (Shipped), 9 (Disputed)**;
  see `docs/DEMO_SCRIPT.md`
- Contract unit tests: 17 passing (`cargo test --all-targets`)
- Web app: **not yet implemented** (Milestone 3)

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

Four demo deals use the real demo arbiter
`GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ`, with
`e2e-seller` as seller and `e2e-buyer` as buyer. Each is 5 XLM (50,000,000
stroops) with 30-day windows.

| State | Deal ID | Title | Key tx |
|---|---:|---|---|
| Open | 6 | Demo Open - Handmade leather bag | `19c43535e0ced714aa4ff28ca69426a4627103b0b242a5d2b63d5108bad243e1` |
| Funded | 7 | Demo Funded - Limited sneaker drop | `1b8c78889bbb6a8fd7e6872ddeb94542f40471ace185c303529af887bdee68e8` |
| Shipped | 8 | Demo Shipped - Custom denim jacket | `ea99c4e8007e59273b743341cc13c89d3e21e5033e0f713f507d3674adaaaa82` |
| Disputed | 9 | Demo Disputed - Vintage watch | `faaae0a079d2e81c81ec0a2b1b18cefb761bd3bac344970aa110256c621f75d1` |

The contract holds 15 XLM for deals 7, 8, and 9; the Open deal holds 0. Deal 9
is waiting for the real arbiter to resolve it from their wallet. See
`docs/DEMO_SCRIPT.md` for all transaction hashes and resolution steps.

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
- **Frontend:** Milestone 3. Planned choice is React + Vite + TypeScript with
  `@stellar/stellar-sdk` and Freighter, consuming `packages/bindings/`.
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

## Repository layout

```text
contracts/escrow/   Rust Soroban contract and 17 unit tests
apps/web/           Web app placeholder (Milestone 3)
packages/bindings/  Generated TypeScript bindings for the testnet contract
scripts/            Testnet e2e and demo seeding scripts
docs/               PRD, architecture, test plan, demo script, evidence
.github/workflows/  Contract CI
SYSTEM.md           Design decisions, numbers, and protected rules
MODULES.md          Module contracts and red-test mapping
```

## Prerequisites

- Rust toolchain with `wasm32v1-none`
- Stellar CLI `30.1.0`
- Python 3 (used by the bash scripts to parse JSON)
- Node.js 22 and pnpm 10 for the Milestone 3 web app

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

## Testnet reset and redeploy

Stellar testnet can be reset. A reset removes deployed contracts and funded
accounts, so the contract must be redeployed, the e2e keys recreated/funded,
bindings regenerated, and the IDs in `.env.example`, `README.md`,
`docs/ARCHITECTURE.md`, and `docs/DEMO_SCRIPT.md` updated. Step-by-step
commands are in `scripts/README.md`.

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
2026). Milestones 1 and 2 cover the contract core and testnet deployment; the
web app, demo video, and submission are planned for Milestones 3–5.
