import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  FlaskConical,
  Link2,
  PackageCheck,
  Scale,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";

import { DealTimeline } from "@/components/DealTimeline";
import { Logo } from "@/components/Logo";
import { StatusBadge } from "@/components/StatusBadge";
import { useConfig } from "@/context/ConfigContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { DealStatus } from "@/lib/actions";
import { explorerContractUrl } from "@/lib/config";
import { buttonPrimary, buttonSecondary } from "@/lib/styles";
import { shortenAddress } from "@/lib/wallet";

const EXAMPLE_STEPS = [
  { label: "Created", state: "complete" as const },
  { label: "Funded", state: "current" as const },
  { label: "Shipped", state: "upcoming" as const },
  { label: "Released", state: "upcoming" as const },
];

const STEPS = [
  {
    step: "01",
    icon: Link2,
    title: "Create the deal",
    body: "Set the item, price, and delivery windows. Share one link in WhatsApp, Instagram, or a DM.",
  },
  {
    step: "02",
    icon: Wallet,
    title: "Buyer pays safely",
    body: "The buyer connects a testnet wallet and pays. The payment is held safely, not sent to the seller yet.",
  },
  {
    step: "03",
    icon: PackageCheck,
    title: "Confirm and release",
    body: "When the item arrives, the buyer confirms delivery and the seller gets paid. Timeouts and disputes have clear paths too.",
  },
] as const;

const PROTECTIONS = [
  {
    icon: ShieldCheck,
    tag: "Refund",
    title: "Refund if it never ships",
    body: "The buyer's payment is held safely. If the seller never ships, the buyer can reclaim it once the ship window closes.",
    tone: "neutral" as const,
  },
  {
    icon: Clock,
    tag: "Timeout",
    title: "Claim if the buyer goes quiet",
    body: "After shipping, the seller can claim the payment once the confirmation window ends without a delivery confirmation or dispute.",
    tone: "neutral" as const,
  },
  {
    icon: Scale,
    tag: "Arbiter",
    title: "Ask the arbiter to decide",
    body: "If something looks wrong, either side can open a dispute before the confirmation window closes. The assigned arbiter chooses to pay the seller or refund the buyer.",
    tone: "danger" as const,
  },
] as const;

const SEEDED_DEALS: { id: number; title: string; status: DealStatus }[] = [
  { id: 6, title: "Demo Open - Handmade leather bag", status: "Open" },
  { id: 7, title: "Demo Funded - Limited sneaker drop", status: "Funded" },
  { id: 8, title: "Demo Shipped - Custom denim jacket", status: "Shipped" },
  { id: 9, title: "Demo Disputed - Vintage watch", status: "Disputed" },
  { id: 10, title: "Demo Open - anyone can fund", status: "Open" },
];

function SectionIntro({
  id,
  number,
  eyebrow,
  title,
  body,
}: {
  id: string;
  number: string;
  eyebrow: string;
  title: string;
  body?: string;
}) {
  return (
    <div className="max-w-[640px]">
      <p className="type-eyebrow flex items-center gap-2 text-muted">
        <span className="font-mono">{number}</span>
        <span className="h-px w-6 bg-line" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 id={id} className="type-h2 mt-4 text-white">
        {title}
      </h2>
      {body ? <p className="type-body mt-3 max-w-[52ch] text-muted">{body}</p> : null}
    </div>
  );
}

export function LandingPage() {
  useDocumentTitle("Payment held safely for social commerce");
  const config = useConfig();

  return (
    <div className="space-y-16 sm:space-y-20 lg:space-y-24">
      <section className="hero-atmosphere relative isolate -mx-4 -mt-6 overflow-hidden border-b border-line/70 px-4 pb-10 pt-10 sm:-mx-6 sm:-mt-8 sm:px-6 sm:pb-10 sm:pt-14 lg:-mx-8 lg:px-8 lg:pb-12 lg:pt-16">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-10 opacity-50 sm:opacity-100" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1136px] items-center gap-10 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] lg:gap-10">
          <div className="max-w-[640px] lg:max-w-none">
            <p className="type-eyebrow flex items-center gap-2 text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Escrow for social sellers
            </p>
            <h1 className="type-display mt-5 max-w-[19ch] text-white">
              Payment held safely until you confirm delivery.
            </h1>
            <p className="type-body-lg mt-5 max-w-[36ch] text-muted sm:max-w-[48ch] lg:max-w-[52ch]">
              For sellers closing sales in WhatsApp, Instagram, and DMs. Share one link, hold the buyer&apos;s
              payment safely, and release it when the parcel arrives.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/create" className={`${buttonPrimary} w-full px-5 sm:w-auto`}>
                Create a deal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/demo" className={`${buttonSecondary} w-full px-5 sm:w-auto`}>
                See live demo deals
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted sm:gap-x-5 sm:text-[13px]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-mist">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                Payment held safely
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-1 w-1 rounded-full bg-smoke" aria-hidden="true" />
                1% fee
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <FlaskConical className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                Stellar testnet
              </span>
            </div>
          </div>

          <aside
            aria-label="Example deal receipt"
            className="relative mx-auto w-full max-w-[440px] md:mx-0 md:max-w-[640px] lg:max-w-none"
          >
            <div
              className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(circle,rgba(255,99,99,0.1),transparent_68%)] blur-2xl"
              aria-hidden="true"
            />
            <div className="card-raised overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <Logo className="h-5 w-5" />
                  <span className="type-eyebrow text-muted">Example receipt</span>
                </div>
                <span className="type-mono text-muted">Deal #example</span>
              </div>

              <div className="border-t border-line/80 px-5 py-5 sm:px-6 sm:py-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="type-eyebrow text-muted">Handmade leather bag</p>
                    <p className="mt-2 flex items-baseline gap-2">
                      <span className="font-mono text-[2.5rem] font-medium leading-none tracking-[-0.04em] text-white tabular">
                        5
                      </span>
                      <span className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted">XLM</span>
                    </p>
                  </div>
                  <StatusBadge status="Funded" />
                </div>
                <p className="mt-3 flex items-start gap-2 text-pretty text-[13px] leading-5 text-info">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  Payment held safely until delivery is confirmed.
                </p>
              </div>

              <div className="border-t border-line/80 px-5 py-5 sm:px-6">
                <DealTimeline steps={EXAMPLE_STEPS} />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-line/80 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="type-eyebrow text-muted">Seller</p>
                  <p className="mt-1.5 truncate font-mono text-xs text-mist">GBQK…TFIX</p>
                </div>
                <div className="min-w-0">
                  <p className="type-eyebrow text-muted">Buyer</p>
                  <p className="mt-1.5 truncate font-mono text-xs text-mist">GAMM…XDJW</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-line/80 px-5 py-4 sm:px-6">
                <span className="inline-flex items-center gap-2 text-[13px] text-muted">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Ship window
                </span>
                <span className="type-mono tabular text-mist">1 day left</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section aria-labelledby="how-it-works">
        <SectionIntro
          id="how-it-works"
          number="01"
          eyebrow="How it works"
          title="Three steps, one shared link."
          body="Both sides see the same price, timing, and next step. No account, no backend, no chasing transfers in chat."
        />

        <ol className="card-raised mt-8 grid divide-y divide-line/80 overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.step} className="p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface-2 text-muted">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="type-mono text-muted">{item.step}</span>
                </div>
                <h3 className="type-h3 mt-5 text-white">{item.title}</h3>
                <p className="type-small mt-2 text-muted">{item.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section
        aria-labelledby="protections"
        className="grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-14"
      >
        <div>
          <SectionIntro
            id="protections"
            number="02"
            eyebrow="Built for the messy middle"
            title="Clear rules before money moves."
            body="Every deal records its price, ship window, confirm window, and arbiter up front. Both sides see the same terms and the same next step."
          />
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/create" className={`${buttonPrimary} w-full px-5 sm:w-auto`}>
              Start a deal
            </Link>
            <Link to="/help" className={`${buttonSecondary} w-full px-5 sm:w-auto`}>
              How to try each role
            </Link>
          </div>
        </div>

        <ul className="card-raised divide-y divide-line/80 overflow-hidden">
          {PROTECTIONS.map((item) => {
            const Icon = item.icon;
            const iconClass =
              item.tone === "danger"
                ? "border-brand/25 bg-ember text-[#ffc2c2]"
                : "border-line bg-surface-2 text-mist";
            return (
              <li key={item.tag} className="flex items-start gap-4 p-5 sm:p-6">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${iconClass}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="type-h3 text-white">{item.title}</h3>
                    <span className="rounded-md bg-graphite px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                      {item.tag}
                    </span>
                  </div>
                  <p className="type-small mt-2 text-muted">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="live-demo">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionIntro
            id="live-demo"
            number="03"
            eyebrow="Live on testnet"
            title="Five seeded deals to try."
            body="Real testnet records showing every state: open, payment held, shipped, and disputed. Open one to see its terms and available actions."
          />
          <Link
            to="/demo"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full px-3 text-[13px] font-medium text-mist transition-colors hover:bg-white/[0.04] hover:text-brand sm:self-auto"
          >
            Open judge view
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SEEDED_DEALS.map((deal, index) => (
            <Link
              key={deal.id}
              to={`/deal/${deal.id}`}
              className={`card-surface group block p-4 transition-colors hover:border-[#545557] hover:bg-white/[0.015] ${
                index === SEEDED_DEALS.length - 1 ? "sm:col-span-2 lg:col-span-1" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="type-mono text-muted">#{deal.id}</span>
                <StatusBadge status={deal.status} />
              </div>
              <h3 className="mt-3 line-clamp-2 min-h-10 text-[14px] font-medium leading-5 text-white">
                {deal.title}
              </h3>
              <div className="mt-4 flex items-center justify-between border-t border-line/80 pt-3">
                <span className="inline-flex items-baseline gap-1.5 text-mist">
                  <span className="font-mono text-sm font-medium tabular">5</span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">XLM</span>
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-muted transition-colors group-hover:text-white"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="card-raised overflow-hidden">
        <div className="flex flex-col gap-6 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
          <div className="max-w-[640px]">
            <p className="type-eyebrow flex items-center gap-2 text-warning">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Testnet / hackathon build
            </p>
            <h2 className="type-h2 mt-3 text-white">Try the full flow without real money.</h2>
            <p className="type-body mt-3 max-w-[52ch] text-muted">
              Escrowa is a hackathon demo on Stellar Testnet. Create a short demo deal, fund it, ship it, and
              confirm delivery. All balances are demo XLM.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
            <Link to="/create" className={`${buttonPrimary} w-full px-5 sm:w-auto`}>
              Create a deal
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/demo" className={`${buttonSecondary} w-full px-5 sm:w-auto`}>
              See live demo deals
            </Link>
          </div>
        </div>
        <div className="type-mono flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line/80 px-5 py-4 text-muted sm:px-6 lg:px-8">
          <span>Contract {shortenAddress(config.contractId, 8, 8)}</span>
          <span className="text-smoke" aria-hidden="true">
            |
          </span>
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-mist transition-colors hover:text-brand sm:min-h-8"
          >
            Inspect on Stellar Expert
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
