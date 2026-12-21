# Red/Green Fault-Injection Evidence (Milestone 1)

This file records the `system-design-red-tests` evidence for the contract rules
in `SYSTEM.md`. Each fault was injected by temporarily editing the protecting
line, the mapped test was run and observed to fail, the source was restored from
a backup, and the same test was rerun and observed to pass. The original source
files were then diffed against the backups to confirm no fault remained.

All commands were run from `/home/ubuntu/Escrowa` with
`CARGO_NET_OFFLINE=true cargo test --all-targets --offline <test_name>`.

## R-AUTH-1 — authorization

- **Test:** `test_wrong_caller_cannot_satisfy_role_auth`
- **Fault injected:** removed `deal.seller.require_auth();` from `mark_shipped`.
- **RED:** `assertion left == right failed; left: Ok(Ok(())); right: Err(Err(Abort))`
- **GREEN:** `test test::test_wrong_caller_cannot_satisfy_role_auth ... ok`
- **Additional test:** `test_authorization_every_mutating_function_rejects_missing_auth`
  verifies host-level `InvokeError::Abort` for every mutating entrypoint when
  auth is cleared.

## R-STATE-1 — terminal-state immutability

- **Test:** `test_terminal_states_are_immutable`
- **Fault injected:** removed the `if deal.status != Status::Disputed` guard in
  `resolve`.
- **RED:** `assertion left == right failed; left: Err(Ok(BuyerMismatch)); right: Err(Ok(InvalidStatus))`
- **GREEN:** `test test::test_terminal_states_are_immutable ... ok`

## R-FUNDS-1 — payout and fee

- **Test:** `test_happy_path_pays_seller_and_fee_and_clears_contract_balance`
- **Fault injected:** removed the `fee_amount > 0` fee transfer in
  `pay_seller_and_fee`.
- **RED:** `assertion left == right failed; left: 0; right: 1000`
- **GREEN:** `test test::test_happy_path_pays_seller_and_fee_and_clears_contract_balance ... ok`

## R-ARITH-1 — checked arithmetic

- **Test:** `test_math_overflow_checked_for_fee_multiplication`
- **Fault injected:** replaced `checked_mul` in `fee_split` with unchecked `*`.
- **RED:** `attempt to multiply with overflow` at `contracts/escrow/src/lib.rs:424`
- **GREEN:** `test test::test_math_overflow_checked_for_fee_multiplication ... ok`

## R-TIME-1 — strict deadline boundary

- **Test:** `test_timeout_claim_fails_before_window_and_succeeds_after`
- **Fault injected:** changed `timestamp() <= deadline` to `< deadline` in
  `claim_after_timeout`, allowing a claim at the exact deadline.
- **RED:** `assertion left == right failed; left: Ok(Ok(())); right: Err(Ok(TooEarly))`
- **GREEN:** `test test::test_timeout_claim_fails_before_window_and_succeeds_after ... ok`

## R-TTL-1 — persistent TTL extension on read

- **Test:** `test_ttl_extended_on_storage_reads_and_writes`
- **Fault injected:** removed `extend_deal_ttl(env, deal_id);` from
  `get_deal` in `storage.rs`.
- **RED:** `assertion left == right failed; left: 11; right: 3110400`
- **GREEN:** `test test::test_ttl_extended_on_storage_reads_and_writes ... ok`

## Notes and limits

- `R-ROLLBACK-1` is verified by state assertions after failed `create_deal`,
  double `fund_deal`, and `IndexFull` calls (`test_create_deal_valid_and_rejects_invalid_inputs`,
  `test_fund_deal_moves_tokens_and_enforces_preassigned_buyer`,
  `test_user_deal_index_updates_and_caps`). No separate fault injection was
  performed for the host's rollback behavior because that behavior is provided
  by Soroban rather than contract code.
- `R-SECRET-1` is verified by repository inspection and `.gitignore` rules, not
  by a runtime test.
- Tests run against the `soroban-sdk` test host, not against testnet RPC.
