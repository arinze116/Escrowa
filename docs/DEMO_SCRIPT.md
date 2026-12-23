# Escrowa Demo Script (Milestone 5)

> **Status:** Milestones 3–4 web app is implemented in the dark-only Escrowa
> midnight receipts style (M6), with multi-wallet support through Stellar
> Wallets Kit. The testnet contract is live and five demo deals are seeded. The
> demo video and submission are planned for Milestone 5 (target: 2026-12-28).

**Live demo:** https://escrowa-app.vercel.app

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
| Open (no buyer) | 10 | Demo Open - anyone can fund | `b5831208e581772f7d63acc6d25006f606211d79cc209a28ec48497ac4879a85` (create) |

All five deals have `e2e-seller` as seller and the real demo arbiter as arbiter.
Deals 6–9 have `e2e-buyer` preassigned as buyer; deal 10 has **no preassigned
buyer**, so a judge can connect any testnet wallet and fund it. The contract
holds 15 XLM for deals 7, 8, and 9; the Open deals 6 and 10 hold 0. Deals 1–5
are the cancelled probe and the four Milestone 2 e2e deals; filter by title
`Demo` to show only the seeded set.

Deal 10 was added in Milestone 3 with
`bash scripts/seed-demo.sh --only-anyone-open` and is listed in
`.env.example` via `VITE_DEMO_DEAL_IDS=6,7,8,9,10`.

> **Do not resolve deal 9 from scripts or tests.** The owner resolves deal 9
> from the real demo arbiter wallet while recording the demo.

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

## Web app walkthrough for judges

Open the live demo at **https://escrowa-app.vercel.app** (source in
`apps/web`, Vite + React + TypeScript + Tailwind). Routes:

| Route | What to show |
|---|---|
| `/` | Landing page: the problem, three steps, and what happens on timeout or dispute |
| `/create` | Create a deal: title, XLM price, Demo timing toggle (1 min / 2 min) vs realistic windows (1 day / 7 days), optional buyer, Advanced arbiter (defaults to the demo arbiter), then share link + copy + WhatsApp |
| `/deal/:id` | Deal receipt: status badge, timeline, live countdown, terms, role-aware actions, and expandable Details with contract ID, deal ID, and tx hashes |
| `/dashboard` | Selling, Buying, and Arbitrating tabs. Arbitrating reads `next_id` from the contract and scans deals client-side for the connected arbiter |
| `/demo` | The five seeded deals above, status badges, judge instructions, and links to `/help` |
| `/help` | Choose any supported Stellar wallet, switch to Testnet, Friendbot link, and how to try each role |

Suggested live walkthrough:

1. Open `/demo`. Point out deals 6–9 (Open, Funded, Shipped, Disputed) and deal
   10 (Open, anyone can fund).
2. Open deal 10 in a second browser profile with a judge wallet. Connect any
   supported wallet (the picker lists Varial, xBull, Albedo, LOBSTR, Hana, and
   more), fund the deal, and show the pending → success state and explorer
   link.
3. Switch to the seller wallet and mark the deal shipped.
4. Switch back to the buyer wallet and confirm delivery. Show the explorer tx
   and the resulting `Paid` status.
5. Open `/create`, keep Demo timing on, create a 1-minute deal, and show the
   share link, copy button, and WhatsApp share link.
6. Open deal 9 and show the arbiter view (the owner resolves it from the real
   demo arbiter wallet during the recording).
7. Show `/dashboard` Selling/Buying tabs and the Arbitrating tab, plus `/help`
   and the 360 px mobile layout.

## Demo video outline

| Time | Shot | Narration / action |
|---|---|---|
| 0:00–0:20 | Problem | Social-commerce buyers and sellers transact in DMs and pay on faith. Escrowa holds the payment on Stellar until delivery is confirmed. |
| 0:20–1:30 | Happy path | Seller creates a deal and copies the link. Buyer connects a Stellar wallet (Varial desktop extension or any supported wallet) on testnet, funds the deal, seller marks shipped, buyer confirms, funds release. Show the explorer transaction. |
| 1:30–2:15 | Dispute path | Buyer opens a dispute on a shipped deal. Arbiter resolves in favor of the buyer (or seller) and show the resulting balances. |
| 2:15–2:45 | Code quality | Show `cargo test`, CI, and mention timeout/refund paths and the authorization tests. |
| 2:45–3:00 | Vision | WalletConnect and Varial mobile once a Reown project ID is configured, reputation, arbiter marketplace, milestone payments, and why Stellar's speed and low fees fit this use case. |

## Pre-recording checklist

- [x] Testnet contract deployed and initialized with 100 bps fee.
- [x] Demo accounts funded with testnet XLM (native XLM SAC; no trustlines).
- [x] Five seeded deals: Open (6), Funded (7), Shipped (8), Disputed (9), and Open with no buyer (10).
- [x] Explorer links and sample transaction hashes ready for the README.
- [x] Web app routes built and checked at 360 px mobile, tablet, and desktop widths.
- [x] Dark-only Milestone 4 redesign, M5 polish, M6 editorial pass, and M7
  multi-wallet UI checked in headless Chromium at 360, 768, 1280, and 1440 px
  (`docs/design-references/screenshots/m7/`).
- [ ] Manual signing check in Varial desktop extension plus one other wallet
  (for example Albedo or xBull) on a fresh testnet deal. Do not use deal 10 for
  this check; keep it fundable for judges.
- [ ] Optional: add a public Reown project ID to `VITE_WALLETCONNECT_PROJECT_ID`
  to enable WalletConnect and Varial-mobile connection, then test inside Varial
  mobile.

## Exact narration (record in your own voice, about 2 minutes 30 seconds)

0:00 "This is Escrowa. In Nigeria, plenty buying and selling happens inside WhatsApp and Instagram DMs. Buyer is afraid to pay first. Seller is afraid to ship first. Escrowa holds the payment safely on Stellar until delivery is confirmed."

0:20 "I am the seller. I create a deal, title, price in XLM, ship window, confirm window. Demo timing is on, so judges can test timeouts in one minute. I copy the link and send it on WhatsApp."

0:45 "Now I am the buyer. I open the link, I see the terms clearly, I connect my Stellar wallet on testnet, and I fund the deal. My money is now locked in the Soroban contract, not in the seller account. Here is the transaction on Stellar Expert."

1:10 "Seller sees Funded, ships the item, and marks shipped. Buyer receives it and confirms delivery. Contract pays the seller, minus one percent fee. Status is Paid, and here is the release transaction."

1:35 "Unhappy paths work too. Seller does not ship, buyer gets full refund after the ship window. Buyer goes silent, seller claims after the confirm window. And this is deal 9, a live dispute. I am the arbiter, I resolve it now, and the funds move on chain."

2:05 "Under the hood: Rust Soroban contract, seventeen unit tests, one hundred and eight web tests, four testnet flows passing twenty-one of twenty-one assertions, CI green. No backend, no custodial wallet."

2:25 "Escrowa is the safe way to pay online sellers. Next is reputation, arbiter marketplace, milestone payments and local on-ramps. Thank you."

## Recording setup

- Two browser profiles ready: seller wallet and buyer wallet, both on Stellar testnet and Friendbot funded. Varial desktop extension is the primary demo wallet; Albedo or xBull is a no-install backup. Arbiter wallet ready for deal 9 if resolving live.
- Inside the Varial mobile app, the desktop extension cannot work and WalletConnect is disabled until a Reown project ID is set. Record the wallet demo in a desktop browser; the mobile web app can be shown at 360 px without connecting.
- Tabs pre-opened: live demo, /create, /demo, deal 9, Stellar Expert contract page, GitHub Actions green run.
- Create the happy-path deal fresh during recording with Demo timing. Do not fund deal 10 in rehearsal if you want judges to fund it; use a throwaway deal for practice.
- Record 1080p if data allows, else 720p. Speak close to phone mic, quiet room, one take per section is fine, cut joins.
- Show explorer after fund and after release. Zoom browser to 110 percent so text is readable on phone.
- Fallback: if wallet signing stalls, cut to seeded deals 6 to 10 and e2e transaction hashes in README, keep narrating. Do not fake a success screen.
- After upload: paste video URL into docs/SUBMISSION.md and README live demo line, commit, then submit BUIDL.
