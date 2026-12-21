import { ExternalLink, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { DealCard } from "@/components/DealCard";
import { ErrorAlert } from "@/components/ErrorAlert";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useConfig } from "@/context/ConfigContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { explorerContractUrl } from "@/lib/config";
import type { NormalizedDeal } from "@/lib/deal";
import type { MappedError } from "@/lib/errors";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";
import { createEscrowClient, fetchDeals, toAppError } from "@/lib/transactions";
import { shortenAddress } from "@/lib/wallet";

export function DemoPage() {
  useDocumentTitle("Demo deals");
  const config = useConfig();
  const hasDemoIds = config.demoDealIds.length > 0;
  const [deals, setDeals] = useState<NormalizedDeal[]>([]);
  const [loadedTick, setLoadedTick] = useState<number | null>(null);
  const [error, setError] = useState<MappedError | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const loading = hasDemoIds && loadedTick !== reloadTick;

  useEffect(() => {
    if (!hasDemoIds) return;
    let cancelled = false;
    const tick = reloadTick;

    async function load() {
      try {
        const client = createEscrowClient(config);
        const list = await fetchDeals(client, config, config.demoDealIds);
        if (cancelled) return;
        list.sort((a, b) => (a.id === b.id ? 0 : a.id < b.id ? -1 : 1));
        setDeals(list);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(toAppError(err, config).mapped);
      } finally {
        if (!cancelled) setLoadedTick(tick);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [config, hasDemoIds, reloadTick]);

  const openUnassigned = deals.find((deal) => deal.status === "Open" && !deal.buyer);
  const disputed = deals.find((deal) => deal.status === "Disputed");

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Try it yourself</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Demo deals</h1>
          <p className="mt-2 max-w-[60ch] text-muted">
            These deals are live on Stellar Testnet. Open any one to see its terms, timeline, and available actions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadTick((value) => value + 1)}
          disabled={loading}
          className={buttonSecondary}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <section className={`${cardClass} mt-6 p-4 sm:p-5`} aria-labelledby="judge-instructions">
        <h2 id="judge-instructions" className="text-lg font-semibold text-ink">
          For judges: use your own testnet wallet
        </h2>
        <p className="mt-1 text-sm text-muted">
          Connect Varial (formerly Freighter) at the top of the page, make sure it&apos;s on Stellar Testnet, and
          add free testnet XLM with Friendbot. No trustline is needed because deals use native XLM.
        </p>
        <ul className="mt-3 space-y-2 text-sm text-muted">
          {openUnassigned ? (
            <li>
              <span className="font-semibold text-ink">Fund a deal yourself:</span>{" "}
              <Link to={`/deal/${openUnassigned.id.toString()}`} className="font-semibold text-brand underline underline-offset-2">
                Deal #{openUnassigned.id.toString()} — {openUnassigned.title}
              </Link>{" "}
              has no reserved buyer, so your wallet can pay and try the buyer flow.
            </li>
          ) : null}
          {disputed ? (
            <li>
              <span className="font-semibold text-ink">Resolve a dispute:</span> Deal #{disputed.id.toString()} is
              assigned to the demo arbiter wallet{" "}
              <span className="font-mono text-xs text-ink">{shortenAddress(disputed.arbiter, 6, 6)}</span>. Only that
              wallet can choose “Pay seller” or “Refund buyer”.
            </li>
          ) : null}
          <li>
            <span className="font-semibold text-ink">Create your own:</span> use{" "}
            <Link to="/create" className="font-semibold text-brand underline underline-offset-2">
              Create a deal
            </Link>{" "}
            with Demo timing turned on to test countdowns and timeouts in about a minute.
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/help" className={buttonPrimary}>
            Step-by-step wallet help
          </Link>
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className={buttonSecondary}
          >
            Contract on explorer
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      <div className="mt-6">
        {loading && deals.length === 0 ? (
          <LoadingSkeleton rows={4} label="Loading demo deals" />
        ) : error ? (
          <ErrorAlert
            title="We couldn't load the demo deals"
            action={
              <button type="button" onClick={() => setReloadTick((value) => value + 1)} className={buttonPrimary}>
                Try again
              </button>
            }
          >
            {error.message}
          </ErrorAlert>
        ) : !hasDemoIds ? (
          <ErrorAlert kind="info" title="No demo deals configured">
            Set <code className="font-mono">VITE_DEMO_DEAL_IDS</code> to a comma-separated list of deal IDs to show
            them here.
          </ErrorAlert>
        ) : deals.length === 0 ? (
          <div className={`${cardClass} p-6 text-center text-sm text-muted`}>
            None of the configured demo deals were found on testnet. They may have been removed after a testnet reset.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {deals.map((deal) => (
              <DealCard key={deal.id.toString()} deal={deal} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
