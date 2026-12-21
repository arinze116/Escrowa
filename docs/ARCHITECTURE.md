# Escrowa Architecture

Escrowa is a testnet-only escrow system for social-commerce sellers. A seller
creates a deal, a buyer locks a SEP-41 token payment in a Soroban contract, and
the contract releases or refunds the funds according to the deal state machine.

> **Status:** Milestone 2. The contract is deployed and initialized on Stellar
> testnet, TypeScript bindings are generated, the four-path testnet e2e passes,
> and four demo deals are seeded. The web app is Milestone 3.

## Components

| Component | Path | Responsibility |
|---|---|---|
| Escrow contract | `contracts/escrow/` | Holds funds, enforces the state machine, pays seller/fee recipient, refunds buyer, emits events |
| Web app | `apps/web/` | Milestone 3: create/view/fund/confirm/dispute/resolve deals on testnet |
| Bindings | `packages/bindings/` | Generated TypeScript bindings for the deployed testnet contract |
| Scripts | `scripts/` | Testnet e2e and demo-seeding scripts (deployment steps in `scripts/README.md`) |

There is no custom backend. The web app will read from Soroban RPC and write
through the user's Stellar wallet (PRD Section 14.4).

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

The testnet e2e evidence is in `docs/evidence/E2E_TESTNET.md`. The four seeded
demo deals (IDs 6–9) and their states are in `docs/DEMO_SCRIPT.md`.

> Stellar testnet can be reset. A reset invalidates this contract ID and the
> funded accounts; redeploy and regenerate bindings using `scripts/README.md`.

## CI

The contract test suite has 17 tests (see `docs/TEST_PLAN.md`). The
`.github/workflows/contract-ci.yml` workflow runs:

1. `cargo fmt --all -- --check`
2. `cargo clippy --all-targets -- -D warnings`
3. `cargo test --all-targets`
4. `bash -n scripts/*.sh`
5. `stellar contract build --locked`

The testnet e2e (`scripts/e2e-testnet.sh`) runs against the live deployed
contract and is run manually; it is not part of CI because it submits testnet
transactions and waits out 60-second windows. The latest run passed 21/21
assertions (`docs/evidence/E2E_TESTNET.md`).
