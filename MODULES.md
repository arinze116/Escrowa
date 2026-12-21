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

## web-app (Milestone 3, not yet implemented)

- **Owns:** no persistent backend data; browser state and transaction status.
- **Promises:** reads contract state through Soroban RPC; writes through the
  user's wallet; maps every contract error code to a readable message; never
  handles secret keys.
- **Depends on:** Soroban RPC, Freighter (and optional additional wallets), and
  the generated TypeScript bindings in `packages/bindings/`.
- **Fails how:** RPC failure shows retryable error state; wallet rejection
  leaves state unchanged; missing trustline/insufficient balance explains the
  required action.
- **Hard part:** role/status → available-actions logic and 7-decimal amount
  handling.
- **Red tests:** planned in Milestone 3 (see `docs/TEST_PLAN.md`).

## bindings (Milestone 2, generated)

- **Owns:** the generated TypeScript client in `packages/bindings/` for the
  deployed testnet contract.
- **Promises:** exports `Client`, `networks.testnet`, contract types, and every
  contract method; contains no secrets and no committed `node_modules` or
  `dist`.
- **Depends on:** `@stellar/stellar-sdk` and the deployed contract ID.
- **Fails how:** regeneration is required after a redeploy or contract ID
  change; stale bindings point at the old contract.
