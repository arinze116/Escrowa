import {
  ArrowLeft,
  Clock,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { ActionPanel } from "@/components/ActionPanel";
import { CopyButton } from "@/components/CopyButton";
import { DeadlineInfo } from "@/components/DeadlineInfo";
import { DealTimeline } from "@/components/DealTimeline";
import { DetailsDisclosure } from "@/components/DetailsDisclosure";
import { ErrorAlert } from "@/components/ErrorAlert";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useNow } from "@/hooks/useNow";
import { getViewerRole } from "@/lib/actions";
import { formatBps, formatXlm } from "@/lib/amounts";
import { explorerContractUrl, type AppConfig } from "@/lib/config";
import { formatWindow } from "@/lib/countdown";
import { parseDealId, timelineForDeal, type NormalizedDeal } from "@/lib/deal";
import type { MappedError } from "@/lib/errors";
import { buildDealUrl, buildWhatsAppShareUrl } from "@/lib/share";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";
import {
  createEscrowClient,
  fetchDeal,
  fetchDealHistory,
  getBrowserStorage,
  loadStoredHistory,
  mergeHistory,
  toAppError,
  type HistoryEntry,
} from "@/lib/transactions";
import { shortenAddress } from "@/lib/wallet";

function statusSummary(deal: NormalizedDeal): string {
  switch (deal.status) {
    case "Open":
      return deal.buyer
        ? `Reserved for ${shortenAddress(deal.buyer, 6, 6)}. No payment has been made yet.`
        : "No payment yet. Anyone with the link can fund this deal.";
    case "Funded":
      return "The payment is held safely. The seller can now send the item.";
    case "Shipped":
      return "The seller marked this as shipped. Confirm delivery when it arrives, or open a dispute if something is wrong.";
    case "Disputed":
      return "The payment is still held safely while the arbiter reviews the dispute.";
    case "Released":
      return "The payment was released to the seller. This deal is complete.";
    case "Refunded":
      return "The payment was returned to the buyer. This deal is complete.";
    case "Resolved":
      return "The arbiter resolved the dispute. This deal is complete.";
    case "Cancelled":
      return "This deal was cancelled before any payment was made.";
  }
}

function TermRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

async function requestDeal(config: AppConfig, dealId: bigint): Promise<NormalizedDeal> {
  const client = createEscrowClient(config);
  return fetchDeal(client, config, dealId);
}

export function DealPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const dealId = parseDealId(rawId);
  const config = useConfig();
  const { address } = useWallet();
  const nowSecs = useNow(1000);

  const [deal, setDeal] = useState<NormalizedDeal | null>(null);
  const [loadedId, setLoadedId] = useState<bigint | null>(null);
  const [loadError, setLoadError] = useState<MappedError | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    dealId === null ? [] : loadStoredHistory(getBrowserStorage(), config.contractId, dealId),
  );
  const [historyTick, setHistoryTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loading = dealId !== null && loadedId !== dealId;

  useDocumentTitle(deal ? `Deal #${deal.id.toString()} — ${deal.title}` : "Deal");

  const loadDeal = useCallback(
    async () => {
      if (dealId === null) return;
      try {
        const next = await requestDeal(config, dealId);
        setDeal(next);
        setLoadError(null);
      } catch (err) {
        setDeal(null);
        setLoadError(toAppError(err, config).mapped);
      } finally {
        setLoadedId(dealId);
      }
    },
    [config, dealId],
  );

  useEffect(() => {
    if (dealId === null) return;
    let cancelled = false;

    async function load() {
      try {
        const next = await requestDeal(config, dealId as bigint);
        if (cancelled) return;
        setDeal(next);
        setLoadError(null);
      } catch (err) {
        if (cancelled) return;
        setDeal(null);
        setLoadError(toAppError(err, config).mapped);
      } finally {
        if (!cancelled) setLoadedId(dealId as bigint);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [config, dealId]);

  useEffect(() => {
    if (dealId === null) return;
    let cancelled = false;
    const storage = getBrowserStorage();
    void fetchDealHistory(config, dealId).then((entries) => {
      if (cancelled) return;
      const stored = loadStoredHistory(storage, config.contractId, dealId);
      setHistory(mergeHistory([...entries, ...stored]));
    });
    return () => {
      cancelled = true;
    };
  }, [config, dealId, historyTick]);

  const refresh = useCallback(async () => {
    await loadDeal();
    setHistoryTick((value) => value + 1);
  }, [loadDeal]);

  function handleRetry() {
    setLoadedId(null);
    void loadDeal();
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }

  if (dealId === null) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <ErrorAlert kind="warning" title="That deal link isn't valid">
          Deal links look like <code className="font-mono">/deal/12</code>. Check the link or ask the seller for a
          new one.
        </ErrorAlert>
        <div className="flex flex-wrap gap-3">
          <Link to="/demo" className={buttonPrimary}>
            See demo deals
          </Link>
          <Link to="/" className={buttonSecondary}>
            Go home
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <LoadingSkeleton rows={4} label="Loading deal" />
      </div>
    );
  }

  if (loadError || !deal) {
    const notFound = loadError?.code === 7;
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <ErrorAlert
          kind={notFound ? "warning" : "error"}
          title={notFound ? "Deal not found" : "We couldn't load this deal"}
          action={
            notFound ? (
              <div className="flex flex-wrap gap-3">
                <Link to="/demo" className={buttonPrimary}>
                  See demo deals
                </Link>
                <Link to="/dashboard" className={buttonSecondary}>
                  Go to dashboard
                </Link>
              </div>
            ) : (
              <button type="button" onClick={handleRetry} className={buttonPrimary}>
                Try again
              </button>
            )
          }
        >
          {loadError?.message ?? "Something went wrong while loading this deal."}
        </ErrorAlert>
      </div>
    );
  }

  const dealUrl = buildDealUrl(window.location.origin, deal.id);
  const whatsappUrl = buildWhatsAppShareUrl(dealUrl, deal.title, formatXlm(deal.amount));
  const role = getViewerRole(deal, address);
  const viewerLabel =
    role === "seller"
      ? "the seller"
      : role === "buyer"
        ? "the buyer"
        : role === "arbiter"
          ? "the arbiter"
          : address && deal.status === "Open" && !deal.buyer
            ? "a potential buyer"
            : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Dashboard
        </Link>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className={buttonSecondary}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Deal #{deal.id.toString()}
          </span>
          <StatusBadge status={deal.status} />
        </div>
        <h1 className="text-balance break-words text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {deal.title}
        </h1>
        <p className="text-pretty text-muted">{statusSummary(deal)}</p>
      </header>

      <section className={`${cardClass} p-4 sm:p-5`} aria-label="Deal amount and sharing">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Amount</p>
            <p className="mt-0.5 font-mono text-3xl font-bold tabular tracking-tight text-ink sm:text-4xl">
              {formatXlm(deal.amount)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
              {deal.status === "Open"
                ? "Not paid yet. The buyer's payment will be held safely."
                : deal.status === "Released" || deal.status === "Resolved"
                  ? "Payment has been settled."
                  : deal.status === "Refunded" || deal.status === "Cancelled"
                    ? "No money is being held for this deal."
                    : "Payment is held safely until delivery is confirmed."}
            </p>
          </div>
          {viewerLabel ? (
            <span className="rounded bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              You&apos;re viewing as {viewerLabel}
            </span>
          ) : null}
        </div>

        {deal.status === "Open" ? (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <CopyButton value={dealUrl} label="Copy deal link" copiedLabel="Link copied" className={buttonSecondary} />
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className={buttonSecondary}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Share on WhatsApp
            </a>
          </div>
        ) : null}
      </section>

      <section className={`${cardClass} p-4 sm:p-5`} aria-labelledby="progress-heading">
        <h2 id="progress-heading" className="text-sm font-semibold text-ink">
          Progress
        </h2>
        <div className="mt-4">
          <DealTimeline steps={timelineForDeal(deal)} />
        </div>
      </section>

      <DeadlineInfo deal={deal} nowSecs={nowSecs} />

      <section className={`${cardClass} p-4 sm:p-5`} aria-labelledby="terms-heading">
        <h2 id="terms-heading" className="text-sm font-semibold text-ink">
          Deal terms
        </h2>
        <dl className="mt-2 divide-y divide-line">
          <TermRow label="Ship window">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              {formatWindow(deal.shipWindowSecs)}
            </span>
          </TermRow>
          <TermRow label="Confirm window">{formatWindow(deal.confirmWindowSecs)}</TermRow>
          <TermRow label="Platform fee">{formatBps(deal.feeBps)} when the seller is paid</TermRow>
          <TermRow label="Seller">{shortenAddress(deal.seller, 6, 6)}</TermRow>
          <TermRow label="Buyer">
            {deal.buyer ? shortenAddress(deal.buyer, 6, 6) : "Anyone with the link"}
          </TermRow>
          <TermRow label="Arbiter">{shortenAddress(deal.arbiter, 6, 6)}</TermRow>
        </dl>
        <p className="mt-3 text-xs text-muted">
          Full wallet addresses and transaction history are in Details below.{" "}
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-brand underline underline-offset-2"
          >
            View contract on explorer
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </p>
      </section>

      <ActionPanel deal={deal} nowSecs={nowSecs} onChanged={refresh} />

      <DetailsDisclosure deal={deal} history={history} />
    </div>
  );
}
