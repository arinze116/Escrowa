#!/usr/bin/env bash
# Escrowa testnet end-to-end test.
# Runs four paths against the deployed Soroban contract and asserts balances.
# Signing uses the local Stellar CLI key store; no secrets live in this script.
set -euo pipefail

NETWORK="${STELLAR_NETWORK:-testnet}"
CONTRACT_ID="${ESCROW_CONTRACT_ID:-CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV}"
TOKEN_ID="${ESCROW_TOKEN_CONTRACT_ID:-CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC}"
SELLER_KEY="${E2E_SELLER_KEY:-e2e-seller}"
BUYER_KEY="${E2E_BUYER_KEY:-e2e-buyer}"
ARBITER_KEY="${E2E_ARBITER_KEY:-e2e-arbiter}"
READ_SOURCE="${READ_SOURCE_ACCOUNT:-escrowa-deployer}"
FEE_RECIPIENT="${FEE_RECIPIENT_ADDRESS:-GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS}"
AMOUNT="${E2E_AMOUNT_STROOPS:-100000000}"
FEE_BPS="${FEE_BPS:-100}"
WINDOW_SECS="${E2E_WINDOW_SECS:-60}"
WAIT_SECS="${E2E_WAIT_SECS:-70}"
EXPLORER_BASE="${STELLAR_EXPLORER_BASE:-https://stellar.expert/explorer/testnet}"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

TX_COUNTER=0
LAST_TX_HASH=""
LAST_TX_OUTPUT=""
PASS_COUNT=0
FAIL_COUNT=0

die() {
  echo "ERROR: $*" >&2
  exit 1
}

key_address() {
  local name="$1"
  local addr
  addr="$(stellar keys public-key "$name" 2>/dev/null)" || die "cannot read public key for CLI identity '$name'"
  [[ "$addr" =~ ^G[A-Z2-7]{55}$ ]] || die "unexpected public key for '$name': $addr"
  printf '%s\n' "$addr"
}

read_call() {
  local contract="$1"
  shift
  stellar contract invoke \
    --id "$contract" \
    --source-account "$READ_SOURCE" \
    --network "$NETWORK" \
    --send=no \
    -- "$@" 2>/dev/null | tail -n 1
}

balance_of() {
  local address="$1"
  local raw
  raw="$(read_call "$TOKEN_ID" balance --id "$address")"
  raw="${raw//\"/}"
  [[ "$raw" =~ ^-?[0-9]+$ ]] || die "invalid token balance for $address: $raw"
  printf '%s\n' "$raw"
}

deal_json() {
  read_call "$CONTRACT_ID" get_deal --deal_id "$1"
}

deal_status() {
  deal_json "$1" | python3 -c 'import json,sys; print(json.load(sys.stdin)["status"])'
}

tx_fee() {
  local hash="$1"
  local out=""
  local attempt
  for attempt in 1 2 3 4 5; do
    if out="$(stellar tx fetch fee --hash "$hash" --network "$NETWORK" --output json 2>/dev/null)" && [[ -n "$out" ]]; then
      printf '%s\n' "$out" | python3 -c 'import json,sys; print(json.load(sys.stdin)["charged"]["fee"])'
      return 0
    fi
    sleep 1
  done
  die "could not fetch fee for transaction $hash"
}

send_call() {
  local source="$1"
  shift
  TX_COUNTER=$((TX_COUNTER + 1))
  local out="$TMP_DIR/out.$TX_COUNTER"
  local err="$TMP_DIR/err.$TX_COUNTER"
  if ! stellar contract invoke \
    --id "$CONTRACT_ID" \
    --source-account "$source" \
    --network "$NETWORK" \
    -- "$@" >"$out" 2>"$err"; then
    echo "ERROR: transaction failed ($source: $*)" >&2
    grep -v 'dotenv_parent_resolution' "$err" >&2 || true
    exit 1
  fi
  local hash
  hash="$(grep -oE 'Signing transaction: [0-9a-f]{64}' "$err" | awk '{print $3}' | tail -n 1 || true)"
  [[ -n "$hash" ]] || die "no transaction hash found for ($source: $*)"
  LAST_TX_HASH="$hash"
  LAST_TX_OUTPUT="$(cat "$out")"
}

log_tx() {
  local label="$1"
  local hash="$2"
  printf '  %-22s %s\n' "$label" "$hash"
  printf '  %-22s %s/tx/%s\n' "" "$EXPLORER_BASE" "$hash"
}

assert_eq() {
  local label="$1"
  local actual="$2"
  local expected="$3"
  if [[ "$actual" == "$expected" ]]; then
    printf '  PASS  %-34s %s\n' "$label" "$actual"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    printf '  FAIL  %-34s got %s, expected %s\n' "$label" "$actual" "$expected" >&2
    FAIL_COUNT=$((FAIL_COUNT + 1))
    exit 1
  fi
}

create_deal() {
  local title="$1"
  local arbiter="$2"
  local ship_window="$3"
  local confirm_window="$4"
  send_call "$SELLER_KEY" create_deal \
    --seller "$SELLER" \
    --arbiter "$arbiter" \
    --token "$TOKEN_ID" \
    --amount "$AMOUNT" \
    --title "\"$title\"" \
    --ship_window_secs "$ship_window" \
    --confirm_window_secs "$confirm_window"
  local deal_id
  deal_id="$(printf '%s' "$LAST_TX_OUTPUT" | tr -d '"[:space:]')"
  [[ "$deal_id" =~ ^[0-9]+$ ]] || die "could not parse deal id from create_deal output: $LAST_TX_OUTPUT"
  CREATED_DEAL_ID="$deal_id"
}

SELLER="$(key_address "$SELLER_KEY")"
BUYER="$(key_address "$BUYER_KEY")"
ARBITER="$(key_address "$ARBITER_KEY")"

FEE="$((AMOUNT * FEE_BPS / 10000))"
SELLER_NET="$((AMOUNT - FEE))"

echo "Escrowa testnet e2e"
echo "network:        $NETWORK"
echo "contract:       $CONTRACT_ID"
echo "token:          $TOKEN_ID (native XLM SAC)"
echo "seller:         $SELLER ($SELLER_KEY)"
echo "buyer:          $BUYER ($BUYER_KEY)"
echo "arbiter:        $ARBITER ($ARBITER_KEY)"
echo "fee_recipient:  $FEE_RECIPIENT"
echo "amount:         $AMOUNT stroops (10 XLM); fee: $FEE stroops (${FEE_BPS} bps)"
echo "windows:        ${WINDOW_SECS}s; timeout wait: ${WAIT_SECS}s"
echo

# ---------------------------------------------------------------------------
# A. Happy path: create -> fund -> ship -> confirm
# ---------------------------------------------------------------------------
echo "=== Path A: happy path (create -> fund -> ship -> confirm) ==="
S0="$(balance_of "$SELLER")"
B0="$(balance_of "$BUYER")"
F0="$(balance_of "$FEE_RECIPIENT")"
C0="$(balance_of "$CONTRACT_ID")"

create_deal "E2E happy path" "$ARBITER" "$WINDOW_SECS" "$WINDOW_SECS"
DEAL_A="$CREATED_DEAL_ID"; H_A_CREATE="$LAST_TX_HASH"; log_tx "create_deal" "$H_A_CREATE"

send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_A" --buyer "$BUYER"
H_A_FUND="$LAST_TX_HASH"; log_tx "fund_deal" "$H_A_FUND"

send_call "$SELLER_KEY" mark_shipped --deal_id "$DEAL_A"
H_A_SHIP="$LAST_TX_HASH"; log_tx "mark_shipped" "$H_A_SHIP"

send_call "$BUYER_KEY" confirm_delivery --deal_id "$DEAL_A"
H_A_CONFIRM="$LAST_TX_HASH"; log_tx "confirm_delivery" "$H_A_CONFIRM"

sleep 2
S1="$(balance_of "$SELLER")"
B1="$(balance_of "$BUYER")"
F1="$(balance_of "$FEE_RECIPIENT")"
C1="$(balance_of "$CONTRACT_ID")"

FEES_A_SELLER="$(( $(tx_fee "$H_A_CREATE") + $(tx_fee "$H_A_SHIP") ))"
FEES_A_BUYER="$(( $(tx_fee "$H_A_FUND") + $(tx_fee "$H_A_CONFIRM") ))"

echo "  deal_id: $DEAL_A; status: $(deal_status "$DEAL_A")"
echo "  seller delta: $((S1 - S0)); buyer delta: $((B1 - B0)); fee_recipient delta: $((F1 - F0)); contract delta: $((C1 - C0))"
assert_eq "happy status" "$(deal_status "$DEAL_A")" "Released"
assert_eq "happy seller delta" "$((S1 - S0))" "$((SELLER_NET - FEES_A_SELLER))"
assert_eq "happy fee recipient delta" "$((F1 - F0))" "$FEE"
assert_eq "happy buyer delta" "$((B1 - B0))" "$((-AMOUNT - FEES_A_BUYER))"
assert_eq "happy contract balance delta" "$((C1 - C0))" "0"
echo

# ---------------------------------------------------------------------------
# B. Timeout claim: create -> fund -> ship -> wait -> claim_after_timeout
# ---------------------------------------------------------------------------
echo "=== Path B: timeout claim (create -> fund -> ship -> wait -> claim_after_timeout) ==="
S0="$(balance_of "$SELLER")"
B0="$(balance_of "$BUYER")"
F0="$(balance_of "$FEE_RECIPIENT")"
C0="$(balance_of "$CONTRACT_ID")"

create_deal "E2E timeout claim" "$ARBITER" "$WINDOW_SECS" "$WINDOW_SECS"
DEAL_B="$CREATED_DEAL_ID"; H_B_CREATE="$LAST_TX_HASH"; log_tx "create_deal" "$H_B_CREATE"

send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_B" --buyer "$BUYER"
H_B_FUND="$LAST_TX_HASH"; log_tx "fund_deal" "$H_B_FUND"

send_call "$SELLER_KEY" mark_shipped --deal_id "$DEAL_B"
H_B_SHIP="$LAST_TX_HASH"; log_tx "mark_shipped" "$H_B_SHIP"

echo "  waiting ${WAIT_SECS}s for confirm window to expire..."
sleep "$WAIT_SECS"

send_call "$SELLER_KEY" claim_after_timeout --deal_id "$DEAL_B"
H_B_CLAIM="$LAST_TX_HASH"; log_tx "claim_after_timeout" "$H_B_CLAIM"

sleep 2
S1="$(balance_of "$SELLER")"
B1="$(balance_of "$BUYER")"
F1="$(balance_of "$FEE_RECIPIENT")"
C1="$(balance_of "$CONTRACT_ID")"

FEES_B_SELLER="$(( $(tx_fee "$H_B_CREATE") + $(tx_fee "$H_B_SHIP") + $(tx_fee "$H_B_CLAIM") ))"
FEES_B_BUYER="$(( $(tx_fee "$H_B_FUND") ))"

echo "  deal_id: $DEAL_B; status: $(deal_status "$DEAL_B")"
echo "  seller delta: $((S1 - S0)); buyer delta: $((B1 - B0)); fee_recipient delta: $((F1 - F0)); contract delta: $((C1 - C0))"
assert_eq "timeout status" "$(deal_status "$DEAL_B")" "Released"
assert_eq "timeout seller delta" "$((S1 - S0))" "$((SELLER_NET - FEES_B_SELLER))"
assert_eq "timeout fee recipient delta" "$((F1 - F0))" "$FEE"
assert_eq "timeout buyer delta" "$((B1 - B0))" "$((-AMOUNT - FEES_B_BUYER))"
assert_eq "timeout contract balance delta" "$((C1 - C0))" "0"
echo

# ---------------------------------------------------------------------------
# C. Refund: create -> fund -> wait -> refund_unshipped
# ---------------------------------------------------------------------------
echo "=== Path C: refund (create -> fund -> wait -> refund_unshipped) ==="
S0="$(balance_of "$SELLER")"
B0="$(balance_of "$BUYER")"
F0="$(balance_of "$FEE_RECIPIENT")"
C0="$(balance_of "$CONTRACT_ID")"

create_deal "E2E refund unshipped" "$ARBITER" "$WINDOW_SECS" "$WINDOW_SECS"
DEAL_C="$CREATED_DEAL_ID"; H_C_CREATE="$LAST_TX_HASH"; log_tx "create_deal" "$H_C_CREATE"

send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_C" --buyer "$BUYER"
H_C_FUND="$LAST_TX_HASH"; log_tx "fund_deal" "$H_C_FUND"

echo "  waiting ${WAIT_SECS}s for ship window to expire..."
sleep "$WAIT_SECS"

send_call "$BUYER_KEY" refund_unshipped --deal_id "$DEAL_C"
H_C_REFUND="$LAST_TX_HASH"; log_tx "refund_unshipped" "$H_C_REFUND"

sleep 2
S1="$(balance_of "$SELLER")"
B1="$(balance_of "$BUYER")"
F1="$(balance_of "$FEE_RECIPIENT")"
C1="$(balance_of "$CONTRACT_ID")"

FEES_C_SELLER="$(( $(tx_fee "$H_C_CREATE") ))"
FEES_C_BUYER="$(( $(tx_fee "$H_C_FUND") + $(tx_fee "$H_C_REFUND") ))"

echo "  deal_id: $DEAL_C; status: $(deal_status "$DEAL_C")"
echo "  seller delta: $((S1 - S0)); buyer delta: $((B1 - B0)); fee_recipient delta: $((F1 - F0)); contract delta: $((C1 - C0))"
assert_eq "refund status" "$(deal_status "$DEAL_C")" "Refunded"
assert_eq "refund seller delta" "$((S1 - S0))" "$((-FEES_C_SELLER))"
assert_eq "refund fee recipient delta" "$((F1 - F0))" "0"
assert_eq "refund buyer delta" "$((B1 - B0))" "$((-FEES_C_BUYER))"
assert_eq "refund contract balance delta" "$((C1 - C0))" "0"
echo

# ---------------------------------------------------------------------------
# D. Dispute: create -> fund -> ship -> open_dispute -> resolve (seller wins)
# ---------------------------------------------------------------------------
echo "=== Path D: dispute (create -> fund -> ship -> open_dispute -> resolve) ==="
S0="$(balance_of "$SELLER")"
B0="$(balance_of "$BUYER")"
A0="$(balance_of "$ARBITER")"
F0="$(balance_of "$FEE_RECIPIENT")"
C0="$(balance_of "$CONTRACT_ID")"

create_deal "E2E dispute" "$ARBITER" "$WINDOW_SECS" "$WINDOW_SECS"
DEAL_D="$CREATED_DEAL_ID"; H_D_CREATE="$LAST_TX_HASH"; log_tx "create_deal" "$H_D_CREATE"

send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_D" --buyer "$BUYER"
H_D_FUND="$LAST_TX_HASH"; log_tx "fund_deal" "$H_D_FUND"

send_call "$SELLER_KEY" mark_shipped --deal_id "$DEAL_D"
H_D_SHIP="$LAST_TX_HASH"; log_tx "mark_shipped" "$H_D_SHIP"

send_call "$BUYER_KEY" open_dispute --deal_id "$DEAL_D" --caller "$BUYER"
H_D_DISPUTE="$LAST_TX_HASH"; log_tx "open_dispute" "$H_D_DISPUTE"

send_call "$ARBITER_KEY" resolve --deal_id "$DEAL_D" --seller_wins true
H_D_RESOLVE="$LAST_TX_HASH"; log_tx "resolve" "$H_D_RESOLVE"

sleep 2
S1="$(balance_of "$SELLER")"
B1="$(balance_of "$BUYER")"
A1="$(balance_of "$ARBITER")"
F1="$(balance_of "$FEE_RECIPIENT")"
C1="$(balance_of "$CONTRACT_ID")"

FEES_D_SELLER="$(( $(tx_fee "$H_D_CREATE") + $(tx_fee "$H_D_SHIP") ))"
FEES_D_BUYER="$(( $(tx_fee "$H_D_FUND") + $(tx_fee "$H_D_DISPUTE") ))"
FEES_D_ARBITER="$(( $(tx_fee "$H_D_RESOLVE") ))"

echo "  deal_id: $DEAL_D; status: $(deal_status "$DEAL_D")"
echo "  seller delta: $((S1 - S0)); buyer delta: $((B1 - B0)); arbiter delta: $((A1 - A0)); fee_recipient delta: $((F1 - F0)); contract delta: $((C1 - C0))"
assert_eq "dispute status" "$(deal_status "$DEAL_D")" "Resolved"
assert_eq "dispute seller delta" "$((S1 - S0))" "$((SELLER_NET - FEES_D_SELLER))"
assert_eq "dispute fee recipient delta" "$((F1 - F0))" "$FEE"
assert_eq "dispute buyer delta" "$((B1 - B0))" "$((-AMOUNT - FEES_D_BUYER))"
assert_eq "dispute arbiter delta" "$((A1 - A0))" "$((-FEES_D_ARBITER))"
assert_eq "dispute contract balance delta" "$((C1 - C0))" "0"
echo

echo "=== Summary ==="
echo "deals: A=$DEAL_A B=$DEAL_B C=$DEAL_C D=$DEAL_D"
echo "assertions passed: $PASS_COUNT; failed: $FAIL_COUNT"
[[ "$FAIL_COUNT" -eq 0 ]] || exit 1
echo "ALL E2E PATHS PASSED"
