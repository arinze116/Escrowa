# ADR-0001: Escrow contract design for Milestone 1

- Date: 2026-12-21 (Africa/Lagos)
- Status: accepted
- Rule ids affected: R-AUTH-1, R-STATE-1, R-FUNDS-1, R-ARITH-1, R-TIME-1, R-TTL-1, R-ROLLBACK-1

## Context

Escrowa needs a correct, small Soroban contract for a testnet hackathon
submission. The PRD fixes the state machine, storage layout, fee rules, and
error/event requirements. The contract must be easy to audit, compile to a
small WASM artifact, and be testable with `soroban-sdk` test utilities.

## Decision

- Use Rust with `soroban-sdk = "=30.1.0"` and `stellar-cli 30.1.0`, building for
  `wasm32v1-none`.
- Use a workspace with `contracts/escrow` as the only Rust member.
- Store `Config` in instance storage and `Deal(id)` / `UserDeals(address)` in
  persistent storage, extending TTLs on every read/write.
- Snapshot `fee_bps` into each deal at creation and never implement an admin
  function that moves user funds.
- Use `60` seconds to `30` days for both windows, allowing short testnet demo
  windows while keeping an upper bound.
- Cap `UserDeals` at `200` entries per address and return `IndexFull` when full.
- Omit `title_hash` (optional per PRD 7.2) and keep an on-chain title limited to
  80 bytes.
- Accept an explicit `caller: Address` in `open_dispute` because Soroban has no
  implicit `msg.sender`.
- Return `Result<_, EscrowError>` from `get_deal` and `get_config` so missing
  state maps to stable error codes rather than a host panic.
- Do not implement the stretch arbiter-timeout split in Milestone 1.

## Alternatives considered

- **Next.js for the frontend:** deferred to Milestone 3; Vite + React + TS is
  lighter for a static testnet demo and easier to host. Revisit if server-side
  rendering becomes necessary.
- **Custom backend/indexer:** rejected because the PRD prefers no backend and
  the per-address persistent list is sufficient for demo scale. Revisit if the
  200-entry cap becomes limiting.
- **Dynamic fee lookup at payout:** rejected because snapshotting the fee at
  creation prevents config changes from altering existing deals.
- **Store full off-chain descriptions on-chain:** rejected for cost and privacy;
  the short title stays on-chain and detailed evidence stays off-chain.

## Consequences

- The contract is compact (14 exported functions) and has no admin fund-movement
  path.
- The 200-entry cap can reject a very active seller; a later indexer can replace
  the list without changing the state machine.
- Callers of `get_deal`/`get_config` must handle `Result`.
- The arbiter-timeout stretch item remains future work.
- Tests must cover host-level auth rejection and rollback behavior in addition
  to normal error codes.

## Reversal condition

Revisit the storage/indexing design if a demo or production seller approaches
200 deals, or if testnet TTL behavior shows the chosen TTL constants are too
short for realistic deal lifetimes. Revisit the frontend framework in Milestone
3 if static hosting or RPC latency proves inadequate.
