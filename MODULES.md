# MODULES.md — module contracts

## escrow-contract

- **Owns:** instance `Config`; persistent `Deal(id)` and `UserDeals(address)`;
  token balances held at the contract address.
- **Promises:** every mutating function authenticates the correct role
  (R-AUTH-1); only valid state transitions succeed and terminal states are
  immutable (R-STATE-1); payouts and refunds follow fee rules and clear the
  contract balance (R-FUNDS-1); arithmetic is checked (R-ARITH-1); deadlines use
  strict boundaries (R-TIME-1); TTLs are extended and the index is capped
  (R-TTL-1); errors roll back partial changes (R-ROLLBACK-1).
- **Depends on:** a SEP-41 token contract (`transfer`), Soroban host
  authorization (`require_auth`), and the ledger timestamp.
- **Fails how:** validation errors return `EscrowError` and roll back the
  invocation; an unauthorized call aborts at the host auth layer; a token
  transfer failure aborts the invocation and rolls back the status update.
- **Hard part:** payout arithmetic and state-transition authorization; ensuring
  no terminal deal can retain funds or be settled twice.
- **Red tests:**
  - `test_wrong_caller_cannot_satisfy_role_auth` → R-AUTH-1
  - `test_authorization_every_mutating_function_rejects_missing_auth` → R-AUTH-1
  - `test_terminal_states_are_immutable` → R-STATE-1
  - `test_happy_path_pays_seller_and_fee_and_clears_contract_balance` → R-FUNDS-1
  - `test_rounding_fee_floor_for_small_amounts` → R-FUNDS-1
  - `test_create_deal_valid_and_rejects_invalid_inputs` → R-ARITH-1, R-ROLLBACK-1
  - `test_math_overflow_checked_for_fee_multiplication` → R-ARITH-1
  - `test_timeout_claim_fails_before_window_and_succeeds_after` → R-TIME-1
  - `test_refund_unshipped_fails_before_window_succeeds_after_and_blocked_after_shipping` → R-TIME-1
  - `test_user_deal_index_updates_and_caps` → R-TTL-1
  - `test_ttl_extended_on_storage_reads_and_writes` → R-TTL-1

## web-app (Milestone 3, implemented)

- **Owns:** no persistent backend data; browser state, theme, and per-deal tx
  history in localStorage. On-chain deal state remains the source of truth.
- **Promises:** reads contract state through Soroban RPC and `@escrowa/bindings`;
  writes through the Varial (formerly Freighter) wallet; shows only actions
  valid for the viewer's role and deal status, with a reason when disabled;
  maps every escrow error code (1–15) and relevant token errors to readable
  messages; handles wallet rejection, insufficient balance, missing trustline,
  and network failures; never handles secret keys; keeps a testnet banner on
  every page and works at 360 px width in light and dark themes.
- **Depends on:** Soroban RPC, `@stellar/stellar-sdk` 17.5.0,
  `@stellar/varial-sdk` 7.0.0, and the generated TypeScript bindings in
  `packages/bindings/`.
- **Fails how:** RPC failure shows a retryable error state; wallet rejection
  leaves state unchanged; insufficient balance explains the fix and links to
  Friendbot; invalid config shows a configuration error screen; invalid deal
  links show a friendly message.
- **Hard part:** role/status → available-actions logic, 7-decimal XLM/stroops
  conversion, and distinguishing escrow vs token errors when codes overlap.
- **Red tests (Vitest, 10 files / 85 tests):**
  - `src/lib/actions.test.ts` — role derivation, 8 statuses × 4 roles matrix,
    funding rules, timing boundaries, wrong-network gating, arbiter resolution
  - `src/lib/errors.test.ts` — escrow codes 1–15, token vs escrow errors,
    wallet/balance/trustline/network mapping, diagnostic-event identification
  - `src/lib/amounts.test.ts` — 7-decimal parsing/formatting, overflow, fee floor
  - `src/lib/countdown.test.ts` — countdown formatting and strict/inclusive
    deadline boundaries
  - `src/lib/validation.test.ts`, `src/lib/deal.test.ts`,
    `src/lib/transactions.test.ts`, `src/lib/config.test.ts`,
    `src/lib/share.test.ts`, `src/lib/wallet.test.ts`

## bindings (Milestone 2, generated)

- **Owns:** the generated TypeScript client in `packages/bindings/` for the
  deployed testnet contract.
- **Promises:** exports `Client`, `networks.testnet`, contract types, and every
  contract method; contains no secrets and no committed `node_modules` or
  `dist`; compiles under TypeScript (`tsc --noEmit` and `tsc` verified in
  Milestone 3).
- **Depends on:** `@stellar/stellar-sdk` and the deployed contract ID.
- **Fails how:** regeneration is required after a redeploy or contract ID
  change; stale bindings point at the old contract.
