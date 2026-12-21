#!/usr/bin/env bash
# Seed Escrowa demo deals on Stellar testnet.
# Uses e2e-seller/e2e-buyer as parties and the real demo arbiter address.
# Re-running creates a fresh set of deals; record the new IDs in docs/DEMO_SCRIPT.md.
# Usage:
#   bash scripts/seed-demo.sh                    # seed all five demo deals
#   bash scripts/seed-demo.sh --only-anyone-open # seed only the no-buyer Open deal
set -euo pipefail

NETWORK="${STELLAR_NETWORK:-testnet}"
CONTRACT_ID="${ESCROW_CONTRACT_ID:-CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV}"
TOKEN_ID="${ESCROW_TOKEN_CONTRACT_ID:-CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC}"
SELLER_KEY="${E2E_SELLER_KEY:-e2e-seller}"
BUYER_KEY="${E2E_BUYER_KEY:-e2e-buyer}"
READ_SOURCE="${READ_SOURCE_ACCOUNT:-escrowa-deployer}"
DEMO_ARBITER="${DEMO_ARBITER_ADDRESS:-GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ}"
AMOUNT="${DEMO_AMOUNT_STROOPS:-50000000}"
SHIP_WINDOW="${DEMO_SHIP_WINDOW_SECS:-2592000}"
CONFIRM_WINDOW="${DEMO_CONFIRM_WINDOW_SECS:-2592000}"
EXPLORER_BASE="${STELLAR_EXPLORER_BASE:-https://stellar.expert/explorer/testnet}"

MODE="all"
case "${1:-}" in
  ""|"--all") MODE="all" ;;
  "--only-anyone-open") MODE="only-anyone-open" ;;
  *) echo "ERROR: unknown argument '${1}'. Use --all or --only-anyone-open." >&2; exit 1 ;;
esac

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

TX_COUNTER=0
LAST_TX_HASH=""
LAST_TX_OUTPUT=""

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

deal_status() {
  read_call "$CONTRACT_ID" get_deal --deal_id "$1" | python3 -c 'import json,sys; print(json.load(sys.stdin)["status"])'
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

create_deal() {
  local title="$1"
  local buyer="${2-$BUYER}"
  local args=(
    create_deal
    --seller "$SELLER"
    --arbiter "$DEMO_ARBITER"
    --token "$TOKEN_ID"
    --amount "$AMOUNT"
    --title "\"$title\""
    --ship_window_secs "$SHIP_WINDOW"
    --confirm_window_secs "$CONFIRM_WINDOW"
  )
  if [[ -n "$buyer" ]]; then
    args+=(--buyer "\"$buyer\"")
  fi
  send_call "$SELLER_KEY" "${args[@]}"
  local deal_id
  deal_id="$(printf '%s' "$LAST_TX_OUTPUT" | tr -d '"[:space:]')"
  [[ "$deal_id" =~ ^[0-9]+$ ]] || die "could not parse deal id from create_deal output: $LAST_TX_OUTPUT"
  CREATED_DEAL_ID="$deal_id"
  CREATED_TX_HASH="$LAST_TX_HASH"
}

assert_status() {
  local deal_id="$1"
  local expected="$2"
  local actual
  actual="$(deal_status "$deal_id")"
  if [[ "$actual" != "$expected" ]]; then
    die "deal $deal_id status is $actual, expected $expected"
  fi
  printf '  deal %s: %s\n' "$deal_id" "$actual"
}

assert_no_buyer() {
  local deal_id="$1"
  local buyer_value
  buyer_value="$(read_call "$CONTRACT_ID" get_deal --deal_id "$deal_id" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("buyer") or "")')"
  if [[ -n "$buyer_value" ]]; then
    die "deal $deal_id has unexpected preassigned buyer: $buyer_value"
  fi
  printf '  deal %s: no buyer preassigned\n' "$deal_id"
}

SELLER="$(key_address "$SELLER_KEY")"
BUYER="$(key_address "$BUYER_KEY")"
[[ "$DEMO_ARBITER" =~ ^G[A-Z2-7]{55}$ ]] || die "invalid demo arbiter address: $DEMO_ARBITER"
[[ "$DEMO_ARBITER" != "$SELLER" && "$DEMO_ARBITER" != "$BUYER" ]] || die "demo arbiter must differ from e2e seller/buyer"

echo "Escrowa demo seed"
echo "mode:          $MODE"
echo "network:       $NETWORK"
echo "contract:      $CONTRACT_ID"
echo "token:         $TOKEN_ID (native XLM SAC)"
echo "seller:        $SELLER ($SELLER_KEY)"
echo "buyer:         $BUYER ($BUYER_KEY)"
echo "demo arbiter:  $DEMO_ARBITER"
echo "amount:        $AMOUNT stroops (5 XLM per deal)"
echo "windows:       ship=${SHIP_WINDOW}s confirm=${CONFIRM_WINDOW}s (30 days)"
echo

if [[ "$MODE" == "all" ]]; then
# 1. Open deal
echo "=== Seeding Open deal ==="
create_deal "Demo Open - Handmade leather bag"
DEAL_OPEN="$CREATED_DEAL_ID"; TX_OPEN_CREATE="$CREATED_TX_HASH"
printf '  create_deal  %s\n' "$TX_OPEN_CREATE"
assert_status "$DEAL_OPEN" "Open"
echo

# 2. Funded deal
echo "=== Seeding Funded deal ==="
create_deal "Demo Funded - Limited sneaker drop"
DEAL_FUNDED="$CREATED_DEAL_ID"; TX_FUNDED_CREATE="$CREATED_TX_HASH"
printf '  create_deal  %s\n' "$TX_FUNDED_CREATE"
send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_FUNDED" --buyer "$BUYER"
TX_FUNDED_FUND="$LAST_TX_HASH"
printf '  fund_deal    %s\n' "$TX_FUNDED_FUND"
assert_status "$DEAL_FUNDED" "Funded"
echo

# 3. Shipped deal
echo "=== Seeding Shipped deal ==="
create_deal "Demo Shipped - Custom denim jacket"
DEAL_SHIPPED="$CREATED_DEAL_ID"; TX_SHIPPED_CREATE="$CREATED_TX_HASH"
printf '  create_deal  %s\n' "$TX_SHIPPED_CREATE"
send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_SHIPPED" --buyer "$BUYER"
TX_SHIPPED_FUND="$LAST_TX_HASH"
printf '  fund_deal    %s\n' "$TX_SHIPPED_FUND"
send_call "$SELLER_KEY" mark_shipped --deal_id "$DEAL_SHIPPED"
TX_SHIPPED_SHIP="$LAST_TX_HASH"
printf '  mark_shipped %s\n' "$TX_SHIPPED_SHIP"
assert_status "$DEAL_SHIPPED" "Shipped"
echo

# 4. Disputed deal (real arbiter resolves later from their wallet)
echo "=== Seeding Disputed deal ==="
create_deal "Demo Disputed - Vintage watch"
DEAL_DISPUTED="$CREATED_DEAL_ID"; TX_DISPUTED_CREATE="$CREATED_TX_HASH"
printf '  create_deal  %s\n' "$TX_DISPUTED_CREATE"
send_call "$BUYER_KEY" fund_deal --deal_id "$DEAL_DISPUTED" --buyer "$BUYER"
TX_DISPUTED_FUND="$LAST_TX_HASH"
printf '  fund_deal    %s\n' "$TX_DISPUTED_FUND"
send_call "$SELLER_KEY" mark_shipped --deal_id "$DEAL_DISPUTED"
TX_DISPUTED_SHIP="$LAST_TX_HASH"
printf '  mark_shipped %s\n' "$TX_DISPUTED_SHIP"
send_call "$BUYER_KEY" open_dispute --deal_id "$DEAL_DISPUTED" --caller "$BUYER"
TX_DISPUTED_DISPUTE="$LAST_TX_HASH"
printf '  open_dispute %s\n' "$TX_DISPUTED_DISPUTE"
assert_status "$DEAL_DISPUTED" "Disputed"
echo
fi

# 5. Open deal with no preassigned buyer (anyone can fund)
echo "=== Seeding Open deal - anyone can fund ==="
create_deal "Demo Open - anyone can fund" ""
DEAL_OPEN_ANYONE="$CREATED_DEAL_ID"; TX_OPEN_ANYONE_CREATE="$CREATED_TX_HASH"
printf '  create_deal  %s\n' "$TX_OPEN_ANYONE_CREATE"
assert_status "$DEAL_OPEN_ANYONE" "Open"
assert_no_buyer "$DEAL_OPEN_ANYONE"
echo

if [[ "$MODE" == "only-anyone-open" ]]; then
  echo "=== Seeded demo deal ==="
  printf 'Open (anyone) deal_id=%s tx=%s\n' "$DEAL_OPEN_ANYONE" "$TX_OPEN_ANYONE_CREATE"
  echo
  echo "| State | Deal ID | Title | Amount | Buyer | Arbiter | Key tx |"
  echo "|---|---:|---|---:|---|---|---|"
  echo "| Open (anyone) | $DEAL_OPEN_ANYONE | Demo Open - anyone can fund | 5 XLM | not preassigned | $DEMO_ARBITER | \`$TX_OPEN_ANYONE_CREATE\` |"
  echo
  echo "Explorer: $EXPLORER_BASE/contract/$CONTRACT_ID"
  exit 0
fi

echo "=== Seeded demo deals ==="
printf 'Open     deal_id=%s tx=%s\n' "$DEAL_OPEN" "$TX_OPEN_CREATE"
printf 'Funded   deal_id=%s create=%s fund=%s\n' "$DEAL_FUNDED" "$TX_FUNDED_CREATE" "$TX_FUNDED_FUND"
printf 'Shipped  deal_id=%s create=%s fund=%s ship=%s\n' "$DEAL_SHIPPED" "$TX_SHIPPED_CREATE" "$TX_SHIPPED_FUND" "$TX_SHIPPED_SHIP"
printf 'Disputed deal_id=%s create=%s fund=%s ship=%s dispute=%s\n' "$DEAL_DISPUTED" "$TX_DISPUTED_CREATE" "$TX_DISPUTED_FUND" "$TX_DISPUTED_SHIP" "$TX_DISPUTED_DISPUTE"
printf 'Open (anyone) deal_id=%s tx=%s\n' "$DEAL_OPEN_ANYONE" "$TX_OPEN_ANYONE_CREATE"
echo
echo "| State | Deal ID | Title | Amount | Buyer | Arbiter | Key tx |"
echo "|---|---:|---|---:|---|---|---|"
echo "| Open | $DEAL_OPEN | Demo Open - Handmade leather bag | 5 XLM | $BUYER | $DEMO_ARBITER | \`$TX_OPEN_CREATE\` |"
echo "| Funded | $DEAL_FUNDED | Demo Funded - Limited sneaker drop | 5 XLM | $BUYER | $DEMO_ARBITER | \`$TX_FUNDED_FUND\` |"
echo "| Shipped | $DEAL_SHIPPED | Demo Shipped - Custom denim jacket | 5 XLM | $BUYER | $DEMO_ARBITER | \`$TX_SHIPPED_SHIP\` |"
echo "| Disputed | $DEAL_DISPUTED | Demo Disputed - Vintage watch | 5 XLM | $BUYER | $DEMO_ARBITER | \`$TX_DISPUTED_DISPUTE\` |"
echo "| Open (anyone) | $DEAL_OPEN_ANYONE | Demo Open - anyone can fund | 5 XLM | not preassigned | $DEMO_ARBITER | \`$TX_OPEN_ANYONE_CREATE\` |"
echo
echo "Explorer: $EXPLORER_BASE/contract/$CONTRACT_ID"
