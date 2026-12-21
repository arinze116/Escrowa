# Escrowa design system

## Product context and direction

Escrowa is a testnet-only escrow product for social-commerce sellers and buyers
who already talk in WhatsApp, Instagram, and DMs. The web app's job is to make
one unfamiliar idea feel ordinary: the buyer's payment is held safely until
delivery is confirmed, a timeout passes, or an arbiter decides.

The visual direction is **sealed receipt / parcel tracking**. A deal should
read like a clear receipt with a tracking timeline, not like a crypto trading
terminal. The interface should feel calm, specific, and accountable. The
primary copy says "payment held safely" and "release payment"; contract IDs,
token addresses, and transaction hashes live in an expandable Details section.

References and observations are recorded in
`docs/design-references/reference-notes.md`.

## Visual identity

- **Palette:** cool stone canvas, white receipt surfaces, deep jade for held
  and released states, warm amber for testnet/demo notices, crimson for
  disputes and destructive actions. No purple/blue gradients, glows, or
  decorative blur.
- **Composition:** a split hero with a real deal preview, a receipt-like deal
  page with a vertical tracking line, and a compact ledger-style dashboard.
  One bold element per screen: the amount or the next action, never both.
- **Iconography:** Lucide line icons with 1.75px strokes. No emoji as UI icons.
- **Imagery:** no stock photography. The product preview and timeline are the
  visual assets. A small custom seal/parcel mark identifies Escrowa.

## Design tokens

### Colour

Tokens are defined as CSS custom properties in `apps/web/src/index.css` and
exposed to Tailwind through `@theme inline`.

| Role | Light | Dark | Notes |
|---|---|---|---|
| Canvas | `#F4F6F2` | `#0F1614` | Page background |
| Surface | `#FFFFFF` | `#17201D` | Cards, inputs, sheets |
| Surface 2 | `#E9EEE9` | `#202C28` | Quiet grouped panels |
| Ink | `#14201C` | `#EEF4F0` | Primary text |
| Muted | `#5B6B66` | `#A5B5AE` | Secondary text |
| Line | `#D5DED8` | `#2C3A35` | 1px borders and dividers |
| Brand | `#0F6B5C` | `#5ED3BD` | Primary action, links, held safely |
| Brand strong | `#0A5146` | `#8CE3D1` | Hover/pressed brand |
| Brand soft | `#DFF3EE` | `#153B34` | Selected and informational fills |
| Warning | `#9A5B13` | `#FBBF24` | Testnet/demo and timing notices |
| Warning soft | `#FBF0DC` | `#3B2E15` | Notice fills |
| Danger | `#B42318` | `#FDA29B` | Disputes, refunds, destructive actions |
| Danger soft | `#FDE8E6` | `#3D1D1A` | Error and dispute fills |
| Success | `#177245` | `#6EE7A8` | Released/confirmed |
| Success soft | `#E1F3E8` | `#173626` | Success fills |

Measured contrast ratios (WCAG 2.1 relative luminance, checked 2026-12-21):

| Pair | Ratio |
|---|---:|
| Light ink on canvas | 15.41:1 |
| Light muted on canvas | 5.16:1 |
| Light ink on surface | 16.76:1 |
| Light muted on surface | 5.62:1 |
| Light brand on surface | 6.41:1 |
| White on light brand | 6.41:1 |
| Light danger on surface | 6.57:1 |
| Light warning on surface | 5.41:1 |
| Dark ink on canvas | 16.45:1 |
| Dark muted on canvas | 8.58:1 |
| Dark ink on surface | 14.94:1 |
| Dark muted on surface | 7.79:1 |
| Dark brand on surface | 9.14:1 |
| Dark canvas on brand | 10.07:1 |
| Dark danger on surface | 8.58:1 |
| Dark warning on surface | 9.98:1 |

All body-text pairs exceed 4.5:1. Focus rings use a 2px brand outline with a
2px offset.

### Typography

- **UI/body:** `DM Sans Variable` (local `@fontsource-variable/dm-sans`), a
  humanist sans that stays legible at 360px.
- **Amounts, addresses, countdowns, hashes:** `IBM Plex Mono` (local
  `@fontsource/ibm-plex-mono`), because financial and transaction details
  benefit from fixed-width digits and unambiguous characters.
- **Scale:** display `clamp(2.25rem, 7vw, 3.75rem)` / 1.05; h1 `2rem` / 1.15;
  h2 `1.5rem` / 1.2; h3 `1.125rem` / 1.3; body `1rem` / 1.6; small `0.875rem`
  / 1.5; caption `0.75rem` / 1.4. Numeric tokens use `font-variant-numeric:
  tabular-nums`.
- Body lines are capped at `68ch`; long addresses use monospace and wrapping,
  not tiny text.

### Spacing, grid, radii, elevation

- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64. Use 16px as the default
  card padding on mobile and 24px from tablet up.
- **Container:** max-width 1120px; page gutter 16px mobile, 24px tablet, 32px
  desktop.
- **Grid:** 12 columns desktop, 8 tablet, 1 mobile. Hero and create pages use a
  7/5 split; deal page uses 8/4; dashboard is full-width with a 3-column summary
  row only when it earns its place.
- **Radii:** 4px for inputs and status stamps, 8px for cards, 12px for large
  panels and sheets, 999px only for dots, toggles, and small status markers.
- **Borders:** 1px `--line` is the default separation. Shadows are quiet:
  `0 1px 2px rgb(20 32 28 / 0.06)` for cards and `0 12px 32px rgb(20 32 28 /
  0.12)` only for popovers. Dark mode uses borders more than shadows.
- **Z-index:** base 0, sticky header 20, testnet banner 30, popover 40, modal
  or mobile sheet 50, toast 60.

## Layout and navigation

- Every route has a persistent testnet banner at the top:
  "Stellar testnet · demo money only". It is never hidden.
- Desktop header: Escrowa mark, primary nav (Home, Create deal, Dashboard,
  Demo, Help), theme toggle, wallet button.
- Mobile header: Escrowa mark, theme toggle, wallet button. A fixed bottom nav
  exposes Home, Create, Deals, Demo, and Help with 44px targets and safe-area
  padding.
- Wrong-network state adds a full-width warning directly below the testnet
  banner, with a "Check again" action. Transaction buttons stay disabled until
  the wallet is on Testnet.
- Page hierarchy: route title, one-sentence purpose, then the task. Secondary
  technical detail is in a native `<details>` disclosure.

## Components and states

- **Buttons:** primary (jade fill), secondary (surface + border), quiet text,
  danger (crimson). Minimum 44px height on touch. Press uses
  `transform: scale(0.97)` for 160ms. Hover styles are gated by
  `@media (hover: hover) and (pointer: fine)`.
- **Status badge:** rectangular stamp with 4px radius, a status dot, and text.
  Statuses: Open, Funded, Shipped, Disputed, Released, Refunded, Resolved,
  Cancelled. Colour is never the only signal.
- **Deal timeline:** vertical line on mobile and horizontal on wide screens:
  Created → Funded → Shipped → Released, with Refunded, Disputed → Resolved,
  and Cancelled branches. Current step is filled; future steps are outlined.
- **Action cards:** only actions valid for the viewer's role and the deal's
  status appear. Each action has a one-line explanation. Timing-disabled
  actions remain visible with the exact reason ("Available after 20:41").
- **Forms:** visible labels, helper text, inline errors, `aria-invalid`, and
  focus on the first invalid field after submit. Placeholders are examples,
  not labels. Submit shows pending, wallet approval, submitting, success, or a
  readable error.
- **Loading:** skeleton rows that match the final layout, so the deal page does
  not shift. Empty states invite the next step (create a deal, open demo, or
  connect a wallet). Errors use the same bordered alert family with a retry
  action.
- **Share receipt:** after creating a deal, show the link, a copy button with
  announced feedback, and a WhatsApp share link.
- **Details:** native disclosure containing contract ID, deal ID, token ID,
  arbiter, and transaction hashes, each with an explorer link where useful.

## Motion

Motion is quiet and informational. No looping animation, no scroll-jacking, and
no entrance animation on product screens. Ordinary transitions are 160-240ms
ease-out; hover/colour transitions are 160ms ease; press feedback is 160ms
ease-out. The only allowed transform animation is a small popover enter at
`scale(0.96)` plus opacity (never `scale(0)`). Under
`prefers-reduced-motion: reduce`, movement and transform are removed while
opacity and colour feedback remain.

## Accessibility requirements

- WCAG 2.1 AA contrast for body text (4.5:1) and large/UI text (3:1).
- Visible focus-visible ring on every interactive element; full keyboard path
  for nav, wallet menu, tabs, disclosures, forms, and actions.
- Dashboard tabs implement `role="tablist"`, arrow-key navigation, Home/End,
  and `aria-controls`.
- Every input has a visible label and an associated error/help description.
- Transaction and copy feedback uses `aria-live` regions; errors use
  `role="alert"`.
- Touch targets are at least 44px. No hover-only content. Safe-area insets are
  respected on mobile.
- Layout is checked at 360px, 390px, 768px, 1024px, and 1280px.

## Performance constraints

- No backend; reads go directly to Soroban RPC through the generated bindings.
- Initial deal load shows a skeleton immediately and should render real state
  in under 3 seconds on a normal connection. RPC failures show a retry action.
- No heavy animation, chart, or UI-kit dependency. Icons are tree-shaken from
  Lucide; fonts are local variable/weight files.
- Client-side arbiter scanning is acceptable at testnet scale; the dashboard
  fetches deals in parallel and limits concurrency if needed.

## Product-specific anti-patterns

- Do not say "smart contract" in primary copy. Use "payment held safely" or
  "escrow". Keep technical identifiers in Details.
- Do not use crypto hype, token-price charts, wallet jargon, or fake trust
  badges. No invented user counts, ratings, or security claims.
- Do not use purple gradients, dark neon fintech, glass panels, generic
  three-card feature grids, or pill-shaped controls everywhere.
- Do not show an action the connected role cannot perform. Disabled actions
  must state the exact condition that unlocks them.
- Do not imply real money or mainnet. The testnet banner is always present.
