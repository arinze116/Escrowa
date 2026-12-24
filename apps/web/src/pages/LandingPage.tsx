import { ArrowRight, ExternalLink } from "lucide-react";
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
    title: "Create the deal",
    body: "Set the item, price, and delivery windows. Share one link in WhatsApp, Instagram, or a DM.",
  },
  {
    title: "Buyer pays safely",
    body: "The buyer connects a testnet wallet and pays. The payment is held safely, not sent to the seller yet.",
  },
  {
    title: "Confirm and release",
    body: "When the item arrives, the buyer confirms delivery and the seller gets paid. Timeouts and disputes have clear paths too.",
  },
] as const;

const PROTECTIONS = [
  {
    title: "Refund if it never ships",
    body: "The buyer's payment is held safely. If the seller never ships, the buyer can reclaim it once the ship window closes.",
  },
  {
    title: "Claim if the buyer goes quiet",
    body: "After shipping, the seller can claim the payment once the confirmation window ends without a delivery confirmation or dispute.",
  },
  {
    title: "Ask the arbiter to decide",
    body: "If something looks wrong, either side can open a dispute before the confirmation window closes. The assigned arbiter chooses to pay the seller or refund the buyer.",
  },
] as const;

const SEEDED_DEALS: { id: number; title: string; status: DealStatus }[] = [
  { id: 14, title: "Demo Open - Handmade leather bag", status: "Open" },
  { id: 15, title: "Demo Funded - Limited sneaker drop", status: "Funded" },
  { id: 16, title: "Demo Shipped - Custom denim jacket", status: "Shipped" },
  { id: 17, title: "Demo Disputed - Vintage watch", status: "Disputed" },
  { id: 18, title: "Demo Open - anyone can fund", status: "Open" },
];

export function LandingPage() {
  useDocumentTitle("Payment held safely for social commerce");
  const config = useConfig();

  return (
    <div className="space-y-14 sm:space-y-16 lg:space-y-24">
      <section className="border-b border-line-soft pt-2 sm:pt-6 lg:pt-8">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.24fr)_minmax(0,0.76fr)] lg:gap-12">
          <div>
            <p className="type-label text-muted">Escrow for social-commerce sellers</p>
            <h1 className="type-display mt-5 max-w-[19ch] text-white lg:max-w-none">
              Payment held safely until you confirm delivery.
            </h1>
            <p className="type-body-lg mt-5 max-w-[36ch] text-muted sm:max-w-[48ch] lg:max-w-[52ch]">
              For sellers closing sales in WhatsApp, Instagram, and DMs. Share one link, hold the buyer&apos;s
              payment safely, and release it when the parcel arrives.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/create" className={`${buttonPrimary} w-full sm:w-auto`}>
                Create a deal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/demo" className={`${buttonSecondary} w-full sm:w-auto`}>
                See live demo deals
              </Link>
            </div>

            <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
              <li>Payment held safely</li>
              <li>1% fee</li>
              <li>Stellar testnet</li>
            </ul>
          </div>

          <aside aria-label="Example deal receipt" className="reveal-once w-full max-w-[440px] lg:max-w-none lg:justify-self-end">
            <div className="card-raised overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <Logo className="h-[18px] w-[18px]" />
                  <span className="type-label text-muted">Example receipt</span>
                </div>
                <span className="type-mono text-muted">Deal #example</span>
              </div>

              <div className="border-t border-line-soft px-5 py-5 sm:px-6 sm:py-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-white">Handmade leather bag</p>
                    <p className="mt-3 flex items-baseline gap-2">
                      <span className="font-mono text-[2.5rem] font-medium leading-none tracking-[-0.03em] text-white tabular">
                        5
                      </span>
                      <span className="text-sm text-muted">XLM</span>
                    </p>
                  </div>
                  <StatusBadge status="Funded" />
                </div>
                <p className="mt-3 text-pretty text-[13px] leading-5 text-muted">
                  Payment held safely until delivery is confirmed.
                </p>
              </div>

              <div className="border-t border-line-soft px-5 py-5 sm:px-6">
                <DealTimeline steps={EXAMPLE_STEPS} />
              </div>

              <dl className="divide-y divide-line-soft border-t border-line-soft px-5 sm:px-6">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[13px] text-muted">Seller</dt>
                  <dd className="truncate font-mono text-xs text-mist">GBQK…TFIX</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[13px] text-muted">Buyer</dt>
                  <dd className="truncate font-mono text-xs text-mist">GAMM…XDJW</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[13px] text-muted">Ship window</dt>
                  <dd className="type-mono tabular text-mist">1 day left</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="border-b border-line-soft">
        <div className="max-w-[640px]">
          <h2 id="how-it-works" className="type-h2 text-white">
            Three steps, one shared link.
          </h2>
          <p className="type-body mt-3 max-w-[52ch] text-muted">
            Both sides see the same price, timing, and next step. No account, no backend, no chasing transfers
            in chat.
          </p>
        </div>

        <ol className="mt-8 divide-y divide-line-soft border-t border-line-soft">
          {STEPS.map((item, index) => (
            <li
              key={item.title}
              className="grid gap-2 py-6 sm:grid-cols-[2.5rem_minmax(0,0.9fr)_minmax(0,1.4fr)] sm:gap-6 sm:py-7"
            >
              <span className="type-mono text-muted">{index + 1}</span>
              <h3 className="type-h3 text-white">{item.title}</h3>
              <p className="type-small max-w-[54ch] text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="protections"
        className="grid gap-10 border-b border-line-soft lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16"
      >
        <div>
          <h2 id="protections" className="type-h2 text-white">
            Clear rules before money moves.
          </h2>
          <p className="type-body mt-3 max-w-[42ch] text-muted">
            Every deal records its price, ship window, confirm window, and arbiter up front. Both sides see the
            same terms and the same next step.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/create" className={`${buttonPrimary} w-full sm:w-auto`}>
              Start a deal
            </Link>
            <Link to="/help" className={`${buttonSecondary} w-full sm:w-auto`}>
              How to try each role
            </Link>
          </div>
        </div>

        <dl className="divide-y divide-line-soft border-t border-line-soft lg:border-t-0">
          {PROTECTIONS.map((item, index) => (
            <div key={item.title} className={index === 0 ? "py-5 lg:pt-0 lg:pb-6" : "py-5 lg:py-6"}>
              <dt className="type-h3 text-white">{item.title}</dt>
              <dd className="type-small mt-2 max-w-[58ch] text-muted">{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="live-demo" className="border-b border-line-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[640px]">
            <h2 id="live-demo" className="type-h2 text-white">
              Five seeded deals to try.
            </h2>
            <p className="type-body mt-3 max-w-[52ch] text-muted">
              Real testnet records showing every state: open, payment held, shipped, and disputed. Open one to
              see its terms and available actions.
            </p>
          </div>
          <Link
            to="/demo"
            className="inline-flex min-h-11 shrink-0 items-center text-[13px] font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
          >
            Open judge view
          </Link>
        </div>

        <ul className="mt-8 divide-y divide-line-soft border-y border-line-soft">
          {SEEDED_DEALS.map((deal) => (
            <li key={deal.id}>
              <Link
                to={`/deal/${deal.id.toString()}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 py-4 transition-colors duration-150 hover:bg-white/[0.02] sm:grid-cols-[3rem_minmax(0,1fr)_auto_5rem] sm:items-center sm:gap-4 sm:px-2"
              >
                <span className="type-mono order-1 text-muted">#{deal.id}</span>
                <span className="order-3 min-w-0 text-pretty text-sm font-medium leading-5 text-white sm:order-2">
                  {deal.title}
                </span>
                <StatusBadge
                  status={deal.status}
                  className="order-2 justify-self-end sm:order-3 sm:justify-self-start"
                />
                <span className="order-4 whitespace-nowrap text-right font-mono text-sm text-mist tabular">5 XLM</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="max-w-[620px]">
          <h2 className="type-h2 text-white">Try the full flow without real money.</h2>
          <p className="type-body mt-3 max-w-[52ch] text-muted">
            Escrowa is a hackathon demo on Stellar Testnet. Create a short demo deal, fund it, ship it, and
            confirm delivery. All balances are demo XLM.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
          <Link to="/create" className={`${buttonPrimary} w-full sm:w-auto`}>
            Create a deal
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/demo" className={`${buttonSecondary} w-full sm:w-auto`}>
            See live demo deals
          </Link>
        </div>
        <p className="text-xs text-muted lg:col-span-2">
          Contract{" "}
          <span className="font-mono text-mist">{shortenAddress(config.contractId, 8, 8)}</span>.{" "}
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white sm:min-h-8"
          >
            Inspect on Stellar Expert
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </p>
      </section>
    </div>
  );
}
