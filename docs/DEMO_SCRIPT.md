# Escrowa Demo Script (Milestone 5)

> **Status:** The demo video is planned for Milestone 5 (target: 2026-12-28).
> The testnet contract is live and the four demo deals below are seeded
> (Milestone 2).

Target length: 2–3 minutes.

## Seeded testnet demo deals

Seeded on 2026-12-21 against the deployed contract:

- Network: Stellar testnet
- Contract: `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV`
- Token: native XLM SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Seller: `GBQKFXBIP2WTOCYQUTXLUCZHLN7CRMAA2VDM3VILYTFVD4UBHQICTFIX` (`e2e-seller`)
- Buyer: `GAMM3ZPKK2FNAYTFSE2OUB3JFKKYLZ56C2ZZBRYP63ME7UBLAZVFXDJW` (`e2e-buyer`)
- Arbiter (all seeded deals): `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` (real demo arbiter)
- Amount: 5 XLM (`50,000,000` stroops) per deal
- Windows: 30 days (`2,592,000` seconds) for both ship and confirm

| State | Deal ID | Title | Key transaction |
|---|---:|---|---|
| Open | 6 | Demo Open - Handmade leather bag | `19c43535e0ced714aa4ff28ca69426a4627103b0b242a5d2b63d5108bad243e1` (create) |
| Funded | 7 | Demo Funded - Limited sneaker drop | `1b8c78889bbb6a8fd7e6872ddeb94542f40471ace185c303529af887bdee68e8` (fund) |
| Shipped | 8 | Demo Shipped - Custom denim jacket | `ea99c4e8007e59273b743341cc13c89d3e21e5033e0f713f507d3674adaaaa82` (ship) |
| Disputed | 9 | Demo Disputed - Vintage watch | `faaae0a079d2e81c81ec0a2b1b18cefb761bd3bac344970aa110256c621f75d1` (open dispute) |

All four deals have `e2e-seller` as seller and `e2e-buyer` as buyer (the Open
deal has the buyer preassigned). The contract holds 15 XLM for deals 7, 8, and
9; the Open deal holds 0. Deals 1–5 are the cancelled probe and the four
Milestone 2 e2e deals; filter by title `Demo` to show only the seeded set.

### Resolving the disputed deal

Deal 9 is `Disputed` and has the real demo arbiter
(`GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ`) as its arbiter.
The arbiter's secret key is not on this VPS. Resolve it from the arbiter wallet
against the contract:

```text
resolve(deal_id = 9, seller_wins = true | false)
```

- `seller_wins = true`: seller receives 4.95 XLM, fee recipient receives
  0.05 XLM.
- `seller_wins = false`: buyer receives 5 XLM, no fee.

CLI example using the arbiter's own CLI identity:

```bash
stellar contract invoke \
  --id CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV \
  --source-account <arbiter-key-name> \
  --network testnet \
  -- resolve --deal_id 9 --seller_wins true
```

Replace `<arbiter-key-name>` with the CLI identity for `GDWZ...`. Never commit
or paste a secret key. If testnet resets or `scripts/seed-demo.sh` is re-run,
replace the deal IDs above with the new ones.

## Demo video outline

| Time | Shot | Narration / action |
|---|---|---|
| 0:00–0:20 | Problem | Social-commerce buyers and sellers transact in DMs and pay on faith. Escrowa holds the payment on Stellar until delivery is confirmed. |
| 0:20–1:30 | Happy path | Seller creates a deal and copies the link. Buyer connects Freighter on testnet, funds the deal, seller marks shipped, buyer confirms, funds release. Show the explorer transaction. |
| 1:30–2:15 | Dispute path | Buyer opens a dispute on a shipped deal. Arbiter resolves in favor of the buyer (or seller) and show the resulting balances. |
| 2:15–2:45 | Code quality | Show `cargo test`, CI, and mention timeout/refund paths and the authorization tests. |
| 2:45–3:00 | Vision | Reputation, arbiter marketplace, milestone payments, mobile wallets, and why Stellar's speed and low fees fit this use case. |

## Pre-recording checklist

- [x] Testnet contract deployed and initialized with 100 bps fee.
- [x] Demo accounts funded with testnet XLM (native XLM SAC; no trustlines).
- [x] Four seeded deals in Open, Funded, Shipped, and Disputed states.
- [x] Explorer links and sample transaction hashes ready for the README.
- [ ] Mobile layout checked at 360 px width (Milestone 3).
