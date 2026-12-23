# Escrowa design references

> **Historical note (Milestone 3 discovery).** These references informed the
> original sealed-receipt direction. The current final M6 visual system is the
> dark-only **Escrowa midnight receipts** system, refined against the
> owner-supplied Raycast-style reference, the M5 research basis (Linear,
> Mercury, Stripe, Vercel, Raycast, and high-trust escrow UX), and the owner
> M6 research brief (Linear, Ramp, `navbar.gallery`, `header.design`,
> `cta.gallery`, `land-book`, `godly`, `recent.design`, `landingfolio`, and
> `reactbits`). It is documented in `design.md`. This file is retained for
> research provenance only.

Research date: 2026-12-21. Brief: a mobile-first, testnet-only escrow web app for
social-commerce sellers and buyers who already transact in WhatsApp and DMs.
Primary jobs: create a payment link, fund a deal safely, track delivery, and
resolve a dispute without crypto jargon.

## Pinterest references

The Pinterest MCP search returned anonymous results without a `pin_url` field.
The board URL, source URL, and image URL are recorded below; the limitation is
that the exact pin page could not be opened from the search response.

| # | Reference | Query | Source / board | Observed | Use in Escrowa |
|---|---|---|---|---|---|
| 1 | Fintech UX Design: Building Apps People Trust | fintech mobile app escrow payment protection UI | [board](https://www.pinterest.com/making_productkits/finance-app-ui-design/) · [source](https://payhip.com/MobileKitStudio/blog/news/smarter-finance-app-design-starts-with-these-free-ui-kits/?fintech-ux-design-building-apps-people-trust) · [image](https://i.pinimg.com/originals/ef/94/a1/ef94a1cf7212eef884c8e0a26a7cd310.png) | Deep green/ink surfaces, a prominent balance, trust cues, and a clear payment-success receipt. | Trust cues and receipt-like success state; not the dark green palette itself. |
| 2 | Pay in full sheet | fintech mobile app escrow payment protection UI | [board](https://www.pinterest.com/winterkurt/mobile-interface/) · [image](https://i.pinimg.com/originals/3f/0f/b0/3f0fb083f02937f13beab75c420b1483.jpg) | Bottom-sheet summary with amount hierarchy, fee line, and one primary action. | Summary card with exact fee breakdown and one clear next action. |
| 3 | GIVORA mobile checkout | marketplace payment link checkout mobile app design | [board](https://www.pinterest.com/uipostprototype/payment-screen-ui-design/) · [source](https://payhip.com/AppScreenHub/blog/news/make-every-checkout-feel-seamless-with-free-payment-ui-design-templates/?givora-mobile-e-commerce-checkout-and-payment-ui) · [image](https://i.pinimg.com/originals/87/e9/1d/87e91dcbf3fd422ab049f2e71a9e0c94.jpg) | Calm payment review, grouped order information, visible totals. | Grouped deal terms and a readable review before funding. |
| 4 | BetterCharge dashboard | trustworthy fintech dashboard transaction timeline UI | [board](https://www.pinterest.com/osehfavvy/ui-design/) · [image](https://i.pinimg.com/originals/d0/46/f4/d046f47c7770bb7f6afa7c57f386d626.jpg) | Dense transaction table with restrained status chips and summary metrics. | Dashboard rows, status chips, and clear filtering without a heavy desktop-only shell. |
| 5 | Finance Transaction Dashboard by Pickolab | trustworthy fintech dashboard transaction timeline UI | [board](https://www.pinterest.com/pickolabstudio/dashboard/) · [source](https://dribbble.com/shots/26593133-Finance-Transaction-Dashboard) · [image](https://i.pinimg.com/originals/1d/10/63/1d1063c8a38b147e1e9e50aa7fb65733.png) | Transaction-first hierarchy, compact status labels, and quiet neutral surfaces. | Deal-list hierarchy and compact status labels; avoid chart decoration that has no data. |

Downloaded reference images are in `docs/design-references/pinterest/` (five
736px thumbnails, not production assets).

## Framer Marketplace references

Inspected on 2026-12-21. Marketplace candidates were opened from
[Framer Marketplace](https://www.framer.com/marketplace/templates/) and its
[Fintech category](https://www.framer.com/marketplace/templates/categories/fintech/).

| Candidate | Detail | Live presentation | What was inspected | Relevance |
|---|---|---|---|---|
| Avvyren | [marketplace](https://www.framer.com/marketplace/templates/avvyren/) | [live](https://uxmurad.framer.website/) | Live screenshot at 1440px (`framer/avvyren.png`) | Description says fintech SaaS, but the live page is a dark personal portfolio. Not shortlisted for layout. |
| CAPITRA | [marketplace](https://www.framer.com/marketplace/templates/capitra/) | [live](https://capitra.framer.website/) | Live screenshot at 1440px (`framer/capitra.png`) | Split hero with a concrete product panel, restrained blue, editorial serif display, and compact dashboard metrics. Shortlisted. |
| CASHVÉRA | [marketplace](https://www.framer.com/marketplace/templates/cashv-ra/) | [live](https://xn--cashvra-fya.framer.website/) | Live screenshot at 1440px (`framer/cashvera.png`) | Warm neutral page with a dark embedded app preview, concise pitch, and restrained status chips. Shortlisted. |
| Aldermoor | [marketplace](https://www.framer.com/marketplace/templates/aldermoor/) | [live](https://aldermoor.framer.website/) | Template detail and live URL extracted; no visual capture | Editorial VC template; not relevant to an escrow task flow. |
| Arrival | [marketplace](https://www.framer.com/marketplace/templates/arrival/) | [live](https://arrival.framer.website/) | Template detail and live URL extracted; no visual capture | Startup landing page; useful only as a general hierarchy check. |
| Blocks | [marketplace](https://www.framer.com/marketplace/templates/blocks/) | [live](https://saas-kit.framer.website/) | Template detail and live URL extracted; no visual capture | SaaS kit; not shortlisted because its generic section rhythm would blur the product. |

Shortlisted patterns:

1. **CAPITRA:** show the product in the hero as a concrete working panel instead
   of a decorative illustration. Adopt a split hero with a real deal preview.
2. **CASHVÉRA:** one concise sentence, restrained palette, and an embedded app
   preview with small status chips. Adopt the embedded preview and status chips,
   but keep the page light-first and jade-led rather than warm cream/black.
3. **BetterCharge / Pickolab (Pinterest):** transaction-first rows and compact
   status labels. Adopt a deal list that scans like a receipt ledger.

Patterns avoided: dark-green neon fintech clichés, oversized centered heroes,
generic three-card SaaS sections, purple gradients, glassmorphism, fake metrics,
and copy that claims unverified security or user counts.

## Copyright and licensing

References are inspiration only. No template code, proprietary assets,
illustrations, logos, or distinctive compositions are copied. The Pinterest
images are stored as research evidence; the Framer screenshots are captures of
public live presentations for analysis. All implementation in this repository
is original.

## Access limitations

- Pinterest search results did not expose individual pin URLs. Board and source
  URLs are recorded instead.
- The Framer Marketplace pages were accessible as server-rendered HTML; three
  live presentations were captured with headless Chromium. The remaining three
  were inspected at the detail/URL level only.
- `agent-browser` was not on `PATH`; headless Chromium was used for reference
  captures and later visual QA.
