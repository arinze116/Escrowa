# Escrowa Scripts

Scripts for testing and seeding the deployed Escrowa contract on Stellar
testnet. They never contain secret keys or seed phrases; signing uses identities
in the local Stellar CLI key store (outside this repository).

## Scripts

| Script | Purpose |
|---|---|
| `scripts/e2e-testnet.sh` | Runs happy path, timeout claim, refund, and dispute flows against the deployed contract; asserts exact XLM deltas and zero contract-balance delta; prints every transaction hash; exits non-zero on any failure |
| `scripts/seed-demo.sh` | Creates four demo deals (Open, Funded, Shipped, Disputed) using `e2e-seller`, `e2e-buyer`, and the real demo arbiter address |

Both scripts require `stellar` CLI `30.1.0` and `python3` (for JSON parsing).

## Current testnet values

| Item | Value |
|---|---|
| Network | `testnet` |
| Contract ID | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| WASM hash | `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce` |
| Native XLM SAC token ID | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Deployer/admin public key | `GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL` |
| Fee recipient | `GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS` |
| Demo arbiter | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |
| e2e seller public key | `GBQKFXBIP2WTOCYQUTXLUCZHLN7CRMAA2VDM3VILYTFVD4UBHQICTFIX` |
| e2e buyer public key | `GAMM3ZPKK2FNAYTFSE2OUB3JFKKYLZ56C2ZZBRYP63ME7UBLAZVFXDJW` |
| e2e arbiter public key | `GDOPBURXFQHM56AY3S5UF5REMLI3WQ46XITJIW7N2NCFSWULFFTTLWUE` |

## Run the e2e test

```bash
bash scripts/e2e-testnet.sh
```

The script runs four paths (each deal is 10 XLM):

1. Happy path: create → fund → ship → confirm
2. Timeout claim: create → fund → ship → wait 70s → `claim_after_timeout`
3. Refund: create → fund → wait 70s → `refund_unshipped`
4. Dispute: create → fund → ship → `open_dispute` → `resolve` by `e2e-arbiter`

It prints transaction hashes and explorer links, then asserts exact XLM balance
changes. Source-account transaction fees are fetched with
`stellar tx fetch fee` and subtracted from expected deltas. A full run takes
about three minutes because two paths wait out 60-second windows.

Environment overrides (all optional):

- `ESCROW_CONTRACT_ID`, `ESCROW_TOKEN_CONTRACT_ID`, `STELLAR_NETWORK`
- `E2E_SELLER_KEY`, `E2E_BUYER_KEY`, `E2E_ARBITER_KEY` (CLI key names)
- `READ_SOURCE_ACCOUNT` (identity used for read-only `--send=no` calls; default `escrowa-deployer`)
- `E2E_AMOUNT_STROOPS` (default `100000000` = 10 XLM), `FEE_BPS` (default `100`), `FEE_RECIPIENT_ADDRESS`
- `E2E_WINDOW_SECS` (default `60`), `E2E_WAIT_SECS` (default `70`; must exceed the window)

## Seed demo deals

```bash
bash scripts/seed-demo.sh
```

Creates four 5 XLM deals with 30-day windows using the real demo arbiter
address (`GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ`) as arbiter,
`e2e-seller` as seller, and `e2e-buyer` as buyer. It prints deal IDs and
transaction hashes. Re-running creates a fresh set of deals; update
`docs/DEMO_SCRIPT.md` with the new IDs.

Overrides: `DEMO_ARBITER_ADDRESS`, `DEMO_AMOUNT_STROOPS` (default `50000000` =
5 XLM), `DEMO_SHIP_WINDOW_SECS`, `DEMO_CONFIRM_WINDOW_SECS` (default 30 days),
`E2E_SELLER_KEY`, `E2E_BUYER_KEY`, `ESCROW_CONTRACT_ID`,
`ESCROW_TOKEN_CONTRACT_ID`.

## Rerun everything from scratch

Stellar testnet can be reset. A reset removes deployed contracts and funded
accounts; the old contract ID and WASM hash stop working. Follow these steps to
redeploy and re-test.

### 0. Check disk space

`stellar contract build` and Cargo need roughly 2 GB of cache. Check free space
before building; if it is below 3 GB, run `cargo clean` first.

```bash
df -h /home/ubuntu/Escrowa
```

### 1. Create or fund CLI identities

The deployer key is `escrowa-deployer`; the e2e keys are `e2e-seller`,
`e2e-buyer`, and `e2e-arbiter`. If a key does not exist, generate and fund it
with Friendbot (the CLI stores the secret outside the repo):

```bash
stellar keys generate escrowa-deployer --network testnet --fund
stellar keys generate e2e-seller --network testnet --fund
stellar keys generate e2e-buyer --network testnet --fund
stellar keys generate e2e-arbiter --network testnet --fund
```

To fund an identity on testnet with Friendbot:

```bash
stellar keys fund <name> --network testnet
```

Friendbot normally funds new accounts. If an existing account cannot be
topped up, generate a fresh identity or use a testnet faucet.

Verify public keys only (never print secrets):

```bash
for key in escrowa-deployer e2e-seller e2e-buyer e2e-arbiter; do
  printf '%s: ' "$key"; stellar keys public-key "$key"
done
```

### 2. Build the WASM

```bash
stellar contract build --manifest-path Cargo.toml --locked
sha256sum target/wasm32v1-none/release/escrowa_escrow.wasm
```

The build output is `target/wasm32v1-none/release/escrowa_escrow.wasm`.

### 3. Upload, deploy, and initialize

```bash
# 1) Upload the WASM; prints the WASM hash.
stellar contract upload \
  --wasm target/wasm32v1-none/release/escrowa_escrow.wasm \
  --source-account escrowa-deployer \
  --network testnet

# 2) Deploy using the printed WASM hash; prints the new contract ID.
stellar contract deploy \
  --wasm-hash <WASM_HASH> \
  --source-account escrowa-deployer \
  --network testnet

# 3) Initialize once: admin, 100 bps fee, fee recipient.
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source-account escrowa-deployer \
  --network testnet \
  -- init \
  --admin GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL \
  --fee_bps 100 \
  --fee_recipient GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS

# 4) Verify config and on-chain WASM hash.
stellar contract invoke --id <CONTRACT_ID> --source-account escrowa-deployer \
  --network testnet --send=no -- get_config
stellar contract info hash --contract-id <CONTRACT_ID> --network testnet
```

Note: the first `init` on a fresh contract extends instance TTL and cost about
234 XLM on testnet in the Milestone 2 deployment (measured fee:
`2,342,487,140` stroops). Friendbot funds a new account with 10,000 XLM, so the
deployer has ample balance for upload, deploy, and init.

### 4. Resolve the native XLM token ID

```bash
stellar contract id asset --asset native --network testnet
# -> CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
```

No trustlines are needed because this is Stellar's native XLM asset contract.

### 5. Regenerate TypeScript bindings

```bash
stellar contract bindings typescript \
  --contract-id <CONTRACT_ID> \
  --network testnet \
  --output-dir packages/bindings \
  --overwrite
```

The CLI prints a deprecation warning in 30.1.0 but generates the package. Do
not commit `node_modules` or `dist`.

### 6. Update recorded values

Replace the old contract ID, WASM hash, token ID, and transaction hashes in:

- `.env.example` (`ESCROW_CONTRACT_ID`, `ESCROW_TOKEN_CONTRACT_ID`, `VITE_*`)
- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/DEMO_SCRIPT.md`
- `scripts/README.md` (this table)

### 7. Run the e2e and seed demo deals

```bash
bash scripts/e2e-testnet.sh
bash scripts/seed-demo.sh
```

Record the new e2e output in `docs/evidence/E2E_TESTNET.md` and the new demo
deal IDs in `docs/DEMO_SCRIPT.md`.

## Notes and gotchas

- `stellar contract invoke` requires `--source-account` even for read-only
  calls. Use `--send=no` for reads; the scripts use `escrowa-deployer` for them.
- `Option<Address>` arguments such as `create_deal --buyer` need JSON quoting:
  `--buyer "\"G...\""`. Omitting `--buyer` is valid and leaves the buyer open.
- `stellar contract invoke` prints `Signing transaction: <hash>` to stderr; the
  scripts capture it and print explorer links.
- `stellar` may warn about `settings.dotenv_parent_resolution`; it is harmless
  and does not affect the scripts.
- Testnet can be reset without notice. If RPC calls start failing or accounts
  disappear, redeploy from step 3 and update the IDs.
- Never print, paste, or commit `stellar keys secret <name>`, seed phrases, or
  `.env` files. Only `G...` public addresses and `C...` contract IDs belong in
  the repository.
