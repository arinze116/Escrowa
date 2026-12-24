# Escrowa design system: midnight receipts

## Product context and direction

Escrowa is a testnet-only escrow product for social-commerce sellers and buyers
who already close sales in WhatsApp, Instagram, and DMs. The web app makes one
unfamiliar idea feel ordinary: the buyer's payment is held safely until
delivery is confirmed, a timeout expires, or an arbiter decides.

The system is a dark-only, editorial fintech interface. It uses a void-black
canvas, near-black surfaces, hairline dividers, plain receipt rows, local Inter
typography, and one rationed coral mark. The deal receipt is the only hero
object. Everything else is quiet typography, whitespace, and honest product
state. It is Escrowa wearing a restrained reference language, not a Raycast
clone, and it never borrows another product's copy, logo, download buttons,
screenshots, or invented metrics.

This document reflects the final M6 visual pass plus the M7 multi-wallet UI
additions (2026-12-23): the Stellar Wallets Kit picker, the connected-wallet
menu, and the Varial in-app guidance dialog. The visual pass left contract
code, bindings logic, transaction building, error mapping, routing, and deal
state logic unchanged.

## Reference map: which input informed each element

Research sources were studied for pattern and restraint only. No paid prompt,
template, source code, or artwork was copied.

| Element | Reference input | What was applied |
|---|---|---|
| Navigation | `navbar.gallery` | Quiet single-row bar: logo left, four text links centered, one wallet action right. Solid canvas with a single hairline, no floating glass pill competing with content. Mobile dock uses five plain items. |
| Hero and header composition | `header.design` plus Refero Linear and Ramp | Balanced two-line editorial headline at laptop width, three even lines at 360px, subcopy capped near 52ch, one primary CTA and one quiet secondary CTA, product receipt as the visual. No background grid, glow, or gradient. |
| Calls to action | `cta.gallery` | One primary mist pill per view, verb-first labels, quiet secondary path, plain trust line under the CTAs, no icon stuffing. |
| Receipt and deal object | Refero and Ramp | Flat receipt with plain label/value rows, hairline separators, tabular amount, status in words, horizontal progress line, and no nested bordered wells. |
| Section order and rhythm | `land-book`, `godly`, `recent.design`, `landingfolio` | Varied rhythm: numbered divider rows for steps, two-column text for protections, a plain list for seeded deals, and a final CTA block. Consistent 8px spacing grid and measured section gaps. |
| Motion | `reactbits` | One 240ms reveal on the hero receipt, 150ms popover scale from the trigger, and 150ms property-specific state transitions. No animated backgrounds, no gradient text, and reduced-motion safety. |
| Mark and iconography | Owner M6 brief and logo rules | A custom geometric held-payment mark, readable at 16px, shared by nav, receipt, footer, empty states, and favicon. Functional Lucide icons only at one stroke weight. |
| Palette and surface discipline | Owner-supplied Raycast-style reference | Void-black canvas, ink surfaces, graphite badges, hairline borders, mist primary buttons, and a single coral accent. Dark only. |

Earlier discovery notes live in `docs/design-references/reference-notes.md`.
They are research history, not the current specification.

## Visual identity

- **Dark only.** Canvas `#040506` on every route. There is no light theme, no
  light section, and no theme toggle. A legacy `escrowa-theme` localStorage
  value is cleared at startup so an older preference cannot break the app.
- **Achromatic first.** Surfaces are ink, obsidian, and graphite separated by
  hairline borders. Colour carries state and brand meaning, not decoration.
- **Rationed coral.** The coral pulse (`#ff6363`) is used for the Escrowa mark,
  dispute and error state, and occasional focus emphasis. Primary buttons are
  mist, never chromatic. The hero and body sections have no gradient, glow, or
  grid background.
- **No top testnet banner.** The amber "Stellar testnet · demo money only" strip
  was removed in M6. Testnet honesty stays visible through the quiet nav
  `Testnet` badge, the hero trust line, Help copy, the footer, and deal-level
  notices. This is an owner-approved deviation from PRD W8.
- **Brand mark: Cradle.** One custom inline SVG mark formed by two curved sides
  holding a centre dot, meaning payment held between buyer and seller. It is not
  a package cube, letter tile, or shield. The M6 audit thickened the arcs and
  centre dot and set the nav mark to 24px so it reads as a mark rather than
  punctuation. The same geometry renders in the nav, receipt header, footer,
  share receipt, 404, config error, and favicon. Coral on dark is the single
  system. The favicon is coral on a `#040506` rounded tile and stays readable
  at 16px.
- **Iconography.** Lucide line icons only, stroke width 1.75, at 16px inline
  and 20px in the mobile dock. Icons are functional only: dock navigation,
  copy, external link, wallet, CTA arrow, refresh, disclosure chevron, and
  timeline dots. There are no decorative icons, no shield repetition, no
  circular icon containers, and no icon in every badge or row.
- **Status and state.** Status is always a text label, never colour alone.
  Funded and shipped use a quiet blue wash, released and resolved use a quiet
  green wash, disputed and errors use an ember/coral tint, and testnet timing
  notices use amber.

### Logo candidates and decision

Three candidate marks were rendered in one sheet:
`docs/design-references/screenshots/m6/logo-candidates.png`. Each is shown
large, at 32px and 16px on dark, at 32px and 16px on coral, and in the lockup.

- **A. Cradle (shipped):** two curved sides hold a centre dot. It reads clearly
  at 16px, communicates two parties holding one payment, and does not resemble
  a cube, letter tile, or shield.
- **B. Brackets:** two angular sides around a dot. It is legible, but risks
  reading like code brackets rather than held money.
- **C. Orbit:** two broken arcs around a dot. It is distinctive, but at 16px it
  reads more like a record or target than escrow.

The mark sits inside a 32x32 viewBox with a centre dot at `(16, 16)` of radius
3 and two 2.6px rounded arcs reaching from `y=7.2` to `y=24.8`. In the lockup,
the mark is optically centred against a 600-weight wordmark with `-0.02em`
tracking.

## Design tokens

Tokens are CSS custom properties in `apps/web/src/index.css`, exposed to
Tailwind through `@theme inline`.

| Token | Value | Role |
|---|---|---|
| `--canvas` | `#040506` | App background and header |
| `--surface` | `#07080a` | Panels, cards, footer, mobile dock |
| `--surface-2` | `#111214` | Recessed inputs and wells |
| `--graphite` | `#1b1c1e` | Neutral badges and quiet chips |
| `--ink` | `#ffffff` | Headings and primary text |
| `--mist` | `#e6e6e6` | Primary buttons, active text, key values |
| `--iron` | `#454647` | Text on mist primary buttons |
| `--muted` | `#9c9c9d` | Secondary body copy and quiet controls |
| `--smoke` | `#6a6b6c` | Reserved meta tone only; never required body copy |
| `--line` | `#363739` | Stronger hairlines and receipt border |
| `--line-soft` | `#242527` | Quiet dividers and card borders |
| `--brand` | `#ff6363` | Coral mark and dispute/error emphasis |
| `--brand-strong` | `#ff7f7f` | Coral hover text |
| `--brand-soft` | `rgba(255, 99, 99, 0.12)` | Subtle coral wash |
| `--on-brand` | `#1a0c0c` | Text on solid coral |
| `--ember` | `#452324` | Warm disputed/error surface tint |
| `--warning` | `#f1b85a` | Testnet badge, timing, and caution text |
| `--warning-soft` | `rgba(241, 184, 90, 0.10)` | Caution wash |
| `--danger` | `#ff8585` | Form and inline error text |
| `--danger-soft` | `#452324` | Error surface |
| `--info` | `#56c2ff` | Funded/shipped labels |
| `--info-soft` | `rgba(86, 194, 255, 0.10)` | Info wash |
| `--success` | `#59d499` | Released/resolved labels |
| `--success-soft` | `rgba(89, 212, 153, 0.10)` | Success wash |

### Measured contrast

Calculated with WCAG 2.1 relative luminance on 2026-12-23. All body-copy pairs
exceed 4.5:1. `#6a6b6c` is not used for required text.

| Pair | Ratio | Use |
|---|---:|---|
| White `#ffffff` on canvas `#040506` | 20.40:1 | Headings and primary copy |
| White `#ffffff` on surface `#07080a` | 20.04:1 | Card and receipt headings |
| Muted `#9c9c9d` on canvas `#040506` | 7.44:1 | Secondary body copy |
| Muted `#9c9c9d` on surface `#07080a` | 7.30:1 | Card secondary copy |
| Muted `#9c9c9d` on surface-2 `#111214` | 6.83:1 | Helper text in wells |
| Muted `#9c9c9d` on graphite `#1b1c1e` | 6.22:1 | Quiet chips |
| Smoke `#6a6b6c` on canvas `#040506` | 3.82:1 | Non-essential meta only |
| Iron `#454647` on mist `#e6e6e6` | 7.58:1 | Primary button labels |
| Canvas `#040506` on coral `#ff6363` | 7.01:1 | Coral-facing labels |
| Warning `#f1b85a` on canvas `#040506` | 11.41:1 | Testnet badge and timing notes |
| Danger `#ff8585` on surface `#07080a` | 8.53:1 | Inline errors |
| `#ffc2c2` on ember `#452324` | 9.05:1 | Disputed/error content |
| Info `#56c2ff` on surface `#07080a` | 10.07:1 | Funded/shipped labels |
| Success `#59d499` on surface `#07080a` | 10.78:1 | Released/resolved labels |

## Typography

- **UI and body:** local `@fontsource-variable/inter` 5.3.2 (`"Inter Variable"`,
  then `Inter`, `system-ui`, sans-serif). No external Google Fonts request.
- **Amounts, addresses, countdowns, hashes, meta:** local IBM Plex Mono
  `@fontsource/ibm-plex-mono` 5.3.2 with `GeistMono` and system monospace
  fallbacks. All money and countdown values use tabular numerals.
- **Scale tokens (exact values in `apps/web/src/index.css`):**
  - display `clamp(2.25rem, 6vw, 3.5rem)` / 400 / 1.05 / -0.02em (56px
    desktop, 36px at 360px)
  - h2 `clamp(1.75rem, 4vw, 2.25rem)` / 400 / 1.12 / -0.02em
  - h3 `1.125rem` / 500 / 1.35 / -0.01em
  - body `1rem` / 1.6; body-lg `1.0625rem` / 1.6; small `0.875rem` / 1.55
  - label `0.8125rem` / 500 / 1.4 (sentence case, no uppercase kicker)
  - mono `0.75rem` / 1.5 / tabular numerals
  - eyebrow token `0.6875rem` is retained in the scale but is not used as an
    all-caps label above sections.
- **Weights:** 400, 500, and 600 only. Hierarchy comes from size, spacing, and
  surface tone, not extra weights or colours.
- **Balanced display:** the landing headline is "Payment held safely until you
  confirm delivery." It uses `text-wrap: balance` and `clamp()` sizing. It
  lands on two measured lines at 768px (521px, 439px) and at 1280/1440px
  (634px, 533px), and on three evenly stepped lines at 360px (223px, 245px,
  273px), with no overflow and no orphan word.
- **Prose measure:** body copy is capped near 36-38ch on mobile and 52ch on
  laptop, with `text-wrap: pretty`. Headings use `text-wrap: balance`.
- **No meta punctuation chains.** Trust lines are plain wrapping items, footer
  metadata is stacked lines, and there are no dot-joined or pipe-joined meta
  strings in primary UI.
- Long addresses wrap with `break-all` when shown as full values; compact
  addresses use the monospace stack and tabular numerals.

## Spacing, grid, radii, and elevation

- **Grid:** 8px base rhythm. Page max-width 1200px; gutters 16px mobile, 24px
  tablet, 32px desktop.
- **Section rhythm:** 56px mobile, 64px at the small breakpoint, and 96px on
  laptop between major sections, with hairline dividers on the landing sections.
  Card padding is 20px mobile and 24px laptop; receipt rows use 12-14px
  vertical rhythm.
- **Radii:** 14px for ordinary panels and list cards; 20px for the receipt
  object only; 8px for inputs; 6px for badges; full pills for primary,
  secondary, quiet, and wallet buttons; square corners for the mobile dock.
- **Elevation:** no drop-shadow cards. Ordinary panels use a single hairline
  border and flat ink surface. The receipt uses the only raised treatment: a
  hairline border, inset top highlight `rgba(255,255,255,0.05)`, and inset
  bottom shade `rgba(0,0,0,0.2)`. Nothing is glass and nothing floats over body
  copy.
- **Inputs:** inset obsidian wells (`--surface-2`) with a dark inner shadow,
  1px line border, white text, muted placeholder, 8px radius, and a clear
  focus ring.
- **Buttons:** primary is a mist-filled pill with iron text; secondary is a
  transparent ghost pill with a line border and mist text that turns white on
  hover; quiet actions use text only. Mobile buttons are 48px full width on
  marketing surfaces; laptop buttons are 44px with auto width. Press feedback
  is `scale(0.97)` over 150ms ease-out. Destructive and dispute actions use an
  ember-tinted surface with a clear label. No chromatic CTA buttons.
- **Receipt pattern:** one receipt card shared by the landing preview and
  `/deal/:id`. It has a header row (mark, receipt label, deal number), an item
  row (status in words, title, one prominent tabular amount with a normal gap
  before `XLM`, and one status sentence), a horizontal progress track with
  labels under the dots on every breakpoint, label/value rows for seller, buyer,
  and arbiter with copy controls where appropriate, and a final ship-window row.
  No nested boxes, no "E" tile, no badge shield, and no vertical timeline on
  mobile.

## Layout and navigation

- **No testnet banner strip.** The top of every page starts with the header.
  Testnet is stated quietly in the nav badge, hero trust row, Help copy,
  footer, and deal notices.
- **Desktop header:** sticky solid canvas bar with a single bottom hairline.
  The Cradle mark and 600-weight wordmark sit left; Create deal, Demo,
  Dashboard, and Help sit centered; a quiet amber `Testnet` badge (status dot
  and label) and one pill wallet button sit right. The bar aligns to the 1200px
  content grid.
- **Mobile header:** mark and wordmark left and one compact pill wallet action
  right. The quiet `Testnet` badge is hidden below 480px so it cannot squeeze
  the button; testnet stays visible in the hero trust row, Help, footer, and
  deal notices. When disconnected the action reads "Connect" on phones and
  "Connect wallet" from 640px up, so nothing truncates at 360px. When connected
  it shows the shortened address.
- **Mobile dock:** fixed five-item dock (Home, Create, Deals, Demo, Help) above
  the safe-area inset, with 20px Lucide icons, 11px labels, a plain active top
  indicator, and a hairline top border. Every item is at least 56px tall. The
  footer reserves 104px plus safe-area padding, leaving a measured 41px gap
  between the last footer line and the dock on every route when scrolled to the
  end.
- **Footer:** three plain columns aligned to the content grid: product blurb
  and testnet note, product links, and contract explorer link with "1% fee when
  the seller is paid" and "Demo deals 14 to 18" on separate lines. No pipe meta
  strip.
- **Wrong network:** a quiet warning appears directly below the header with a
  "Check again" action; transaction controls stay disabled with an explanation
  until the wallet is on Testnet.
- **Skip link:** "Skip to content" is the first focusable element.

## Page-by-page adaptation

- **Landing `/`:** plain near-black hero with no grid, glow, or gradient. Left:
  quiet label "Escrow for social-commerce sellers", the balanced 56px/400
  headline, plain subcopy, one mist primary CTA "Create a deal" (with one
  arrow), a quiet secondary "See live demo deals", and a three-item plain trust
  row. Right: the Cradle receipt preview with a real deal shape (title, 5 XLM,
  status, horizontal progress line, parties, ship window). Below, separated by
  hairlines: three numbered step rows, a two-column protection writeup (stacked
  on mobile), a five-row seeded deal list, and a plain final CTA block with the
  contract explorer link.
- **Create `/create`:** one form panel with plain grouped labels (Deal basics,
  Timing, Buyer and arbiter, Review), hairline separators, and no numbered
  section markers. Demo timing is a clearly marked switch with 1-minute and
  2-minute presets; turning it off reveals realistic 1, 3, 7 and 30-day presets.
  Amount stays XLM with exact stroop conversion. Optional buyer, Advanced
  arbiter defaulting to the demo arbiter, inline validation, and a receipt-style
  success state with copy and WhatsApp share.
- **Deal `/deal/:id`:** the receipt is the hero object with the same row
  language as the landing preview. The status badge is text only. Parties are
  label/value rows with copy controls. Progress is a simple horizontal line
  with labels under the dots. Live countdowns use tabular mono. Below the
  receipt: relevant action panel on the left (one primary mist action per
  state, one-line explanations, disabled reasons) and Deal terms plus Details
  on the right. Disputed uses a subtle ember tint, released/resolved a subtle
  green tint, and funded/shipped a subtle blue tint. Full contract, wallet,
  and transaction hashes live in the native Details disclosure.
- **Dashboard `/dashboard`:** ledger header, then a pill segmented control for
  Selling, Buying, and Arbitrating with arrow-key, Home, and End navigation.
  Deal cards are flat hairline rows with text status badges and no decorative
  icons. Empty states are plain and helpful. Arbitrating still scans
  `1..next_id` client-side at testnet scale.
- **Demo `/demo`:** judge command center with a plain three-step instruction
  panel (fund deal 18, resolve deal 17 from the demo arbiter, create a short
  demo deal) and two quiet actions. Five seeded deal cards show status, title,
  amount, windows, and link, with deal 18 highlighted as the fundable Open deal.
- **Help `/help`:** a plain "Choose any Stellar wallet" list with install links
  for Varial, xBull, Albedo, LOBSTR, and Hana, a short note listing the other
  kit modules, and an honest Varial-mobile note. Below: three setup steps
  (switch to Testnet, Friendbot, connect), three role columns, a hairline
  timeout list, and a native FAQ disclosure group. Sentence case throughout,
  no decorative icons.
- **Not found `*`:** plain 404 with the Cradle mark and links home and to the
  demo.

## Components and states

- **Status badge:** compact 6px-radius text pill with no icon. Labels: Open,
  Payment held, Shipped, Disputed, Paid, Refunded, Resolved, Cancelled. Colour
  is never the only signal.
- **Deal timeline:** Created → Funded → Shipped → Released, with Refunded,
  Disputed → Resolved, and Cancelled branches. Complete/current/upcoming states
  have visible labels and screen-reader text; the simple line uses the brand
  only sparingly.
- **Action panel:** only valid role/status actions appear. Each has a one-line
  explanation; disabled actions state the exact condition that unlocks them
  and offer Connect wallet or Check network again when applicable. Destructive
  confirmations use an ember warning surface with clear labels.
- **Transaction status:** pending, wallet approval, submitting, success, and
  error states with explorer links and Friendbot help for insufficient balance.
- **Share receipt:** deal link, copy button with announced feedback, WhatsApp
  share link, and explorer link.
- **Details disclosure:** native `<details>` containing mono identifiers and
  transaction hashes, each with an explorer link where useful.
- **Wallet picker:** the real Stellar Wallets Kit modal, themed dark with a
  dimmed backdrop, hairline surface, and readable 44px minimum rows. It lists
  every shipped module (17 without WalletConnect) with honest "Install" labels,
  fits inside a 360px viewport, and closes on Escape or backdrop click.
- **Connected wallet menu:** wallet name, shortened mono address with copy,
  network status, Check network again, Switch wallet, Disconnect, and Wallet
  setup help. Short labels and a 21rem cap keep it inside 360px.
- **Varial in-app guidance:** when the Varial mobile beacon or
  `FreighterMobile` user agent is detected, Connect opens a focused dialog
  instead of the picker or a "not installed" error. It explains that desktop
  extensions cannot work inside the app, states honestly that WalletConnect is
  not enabled without a Reown project ID, offers working alternate wallets
  (Albedo and xBull first) with popup hints, links to `/help`, and reserves
  bottom space so the mobile dock never covers it.
- **Loading, empty, and error states:** skeleton rows, helpful empty-state
  copy, and the shared alert family with retry where appropriate.
- **Dark-only cleanup:** `ThemeToggle` and `ThemeContext` were removed. The app
  forces `data-theme="dark"`, `color-scheme: dark`, and `theme-color #040506`,
  and clears only the old `escrowa-theme` key.

## Motion

Motion is quiet and answers user action. The only entrance is a single 240ms
fade-and-6px-rise on the hero receipt. Popovers scale from the trigger over
150ms. State transitions specify exact properties (background-color,
border-color, color, transform, opacity) over 150ms ease-out; nothing uses
`transition: all`. Buttons press to `scale(0.97)`. There are no looping
animations, animated backgrounds, scroll-jacking, or gradient text. Under
`prefers-reduced-motion: reduce`, smooth scrolling and all animations collapse
while colour and focus feedback remain.

## Accessibility requirements

- WCAG 2.1 AA contrast for body text (4.5:1) and large/UI text (3:1). Secondary
  body text is `#9c9c9d` or lighter, never the darker reference grey.
- Visible 2px mist focus ring with 2px offset on every interactive element and
  a soft outer halo; keyboard path covers nav, wallet menu, tabs, disclosures,
  forms, and actions.
- Dashboard tabs use `role="tablist"`, `aria-selected`, `aria-controls`,
  roving `tabIndex`, and Left/Right/Home/End keys.
- Every input has a visible label and associated help/error text; errors use
  `aria-invalid` and `role="alert"`.
- Copy and transaction feedback use `aria-live` regions.
- Mobile touch targets are at least 44px for standalone controls, nav items,
  buttons, inputs, and disclosures. Inline sentence links follow the WCAG 2.5.8
  inline-link exception.
- Safe-area insets are respected by the mobile dock. No horizontal page scroll
  at 360px, 768px, 1280px, or 1440px.
- The mobile footer reserves 104px plus safe area for the dock; at 360px the
  last footer line sits 41px above the dock on every audited route when
  scrolled to the end.
- No single-word orphan lines remain at 360px or 1280px on the audited landing,
  create, deal, dashboard, demo, and help routes.
- **First mobile viewport check (360x800, landing):** 9 SVG marks total, all
  functional: 2 Cradle marks (nav and receipt), 1 wallet icon, 1 CTA arrow, and
  5 dock icons. Zero decorative icons and zero shields. The Testnet badge is
  hidden below 480px, so it adds no dot at 360px.
- Screenshots are checked at 360, 768, 1280, and 1440px for the landing page and
  at 360 and 1280px for create, deal 10, deal 9, dashboard, demo, and help, plus
  the real wallet picker and simulated Varial in-app guidance at 360 and 1280px:
  `docs/design-references/screenshots/m7/`. The M6 logo candidate sheet remains
  at `docs/design-references/screenshots/m6/logo-candidates.png`. Full-page
  mobile captures pin the fixed dock to the bottom of the page so the
  screenshots do not show a false mid-page overlay; a separate viewport capture
  verifies the real dock clearance.

## Performance constraints

- No backend and no new runtime UI kit. Reads go directly to Soroban RPC
  through the generated bindings; writes go through the wallet.
- Fonts are local `@fontsource-variable/inter` and
  `@fontsource/ibm-plex-mono`; no external font request.
- Lucide icons are tree-shaken. The design uses CSS borders and one inset
  highlight rather than image assets or animation libraries.
- Final M7 production build (2026-12-23):
  - main JS `index-B497QIPA.js`: 432.95 kB minified, 128.93 kB gzip
  - CSS `index-_VAtN_BC.css`: 48.96 kB minified, 9.57 kB gzip
  - Stellar Wallets Kit loads lazily after Connect is clicked: SDK 72.09 kB,
    HOT Wallet 278.02 kB, Ledger 50.70 kB, WalletConnect 364.82 kB only when a
    Reown project ID is configured.
  - The main entry is about 616 kB smaller than the M6 build (about 125 kB
    smaller gzip) because the wallet kit modules are split out of the landing
    chunk. Vite emits a >500 kB warning for some lazy chunks; the build
    succeeds.

## Product-specific anti-patterns

- Do not use Raycast copy, logos, screenshots, download buttons, or product
  claims. This is Escrowa wearing a restrained dark visual language.
- Do not invent statistics, testimonials, user counts, or fake screenshots.
  Demo deal data must correspond to the real seeded testnet deals.
- Do not add light sections, a theme toggle, stock photography, emoji UI icons,
  external Google Fonts, purple gradient slop, or chromatic CTA buttons.
- Do not add repeated shields, an icon per card/badge/row, circular decorative
  icon containers, coral dots before labels, numbered section labels, mono pipe
  meta rows, hero grids/glows, glass panels, or nested bordered boxes.
- Do not put "smart contract" or wallet jargon in primary copy. Use "payment
  held safely" and keep technical identifiers in Details.
- Do not imply real money or mainnet. Testnet is stated in the nav badge, hero
  trust line, Help, footer, and deal notices.
- Do not show an action the connected role cannot perform. Disabled actions
  must state the exact condition that unlocks them.
