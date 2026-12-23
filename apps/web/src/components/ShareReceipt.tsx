import { CheckCircle2, ExternalLink, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/CopyButton";
import { useConfig } from "@/context/ConfigContext";
import { formatXlm } from "@/lib/amounts";
import { explorerTxUrl } from "@/lib/config";
import { buildDealUrl, buildWhatsAppShareUrl } from "@/lib/share";
import { buttonPrimary, buttonSecondary } from "@/lib/styles";

export function ShareReceipt({
  dealId,
  title,
  amountStroops,
  txHash,
}: {
  dealId: bigint;
  title: string;
  amountStroops: bigint;
  txHash: string;
}) {
  const config = useConfig();
  const dealUrl = buildDealUrl(window.location.origin, dealId);
  const whatsappUrl = buildWhatsAppShareUrl(dealUrl, title, formatXlm(amountStroops));
  const dealPath = `/deal/${dealId.toString()}`;

  return (
    <section className="card-raised p-5 sm:p-7" aria-labelledby="share-receipt-title">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-success/25 bg-success-soft text-success">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-success">Deal created</p>
          <h2 id="share-receipt-title" className="mt-1 text-xl font-medium tracking-[-0.02em] text-white">
            Deal #{dealId.toString()} is ready to share
          </h2>
          <p className="mt-1 text-sm text-muted">
            {title} · {formatXlm(amountStroops)}. Send this link to your buyer.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <label htmlFor="share-deal-url" className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
          Shareable link
        </label>
        <input
          id="share-deal-url"
          readOnly
          value={dealUrl}
          onFocus={(event) => event.currentTarget.select()}
          className="input-well mt-2 min-h-11 w-full rounded-lg px-3.5 py-2.5 font-mono text-sm text-mist outline-none focus-visible:border-mist/70 focus-visible:ring-2 focus-visible:ring-white/10"
        />
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <CopyButton value={dealUrl} label="Copy link" copiedLabel="Link copied" className={`${buttonSecondary} w-full sm:w-auto`} />
        <a href={whatsappUrl} target="_blank" rel="noreferrer" className={`${buttonSecondary} w-full sm:w-auto`}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Share on WhatsApp
        </a>
        <Link to={dealPath} className={`${buttonPrimary} w-full sm:w-auto`}>
          Open deal page
        </Link>
      </div>

      <div className="mt-5 rounded-xl border border-line bg-surface-2 p-3.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">Transaction</p>
        <a
          href={explorerTxUrl(config, txHash)}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-flex min-h-11 items-start gap-1 break-all font-mono text-[11px] leading-5 text-mist underline decoration-line underline-offset-4 transition-colors hover:text-brand sm:min-h-8"
        >
          {txHash}
          <ExternalLink className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
