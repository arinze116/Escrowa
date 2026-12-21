import { CheckCircle2, ExternalLink, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/CopyButton";
import { useConfig } from "@/context/ConfigContext";
import { formatXlm } from "@/lib/amounts";
import { explorerTxUrl } from "@/lib/config";
import { buildDealUrl, buildWhatsAppShareUrl } from "@/lib/share";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";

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
    <section className={`${cardClass} p-4 sm:p-6`} aria-labelledby="share-receipt-title">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden="true" />
        <div>
          <h2 id="share-receipt-title" className="text-lg font-semibold text-ink">
            Deal #{dealId.toString()} is ready to share
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {title} · {formatXlm(amountStroops)}. Send this link to your buyer.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="share-deal-url" className="text-xs font-semibold uppercase tracking-wide text-muted">
          Shareable link
        </label>
        <input
          id="share-deal-url"
          readOnly
          value={dealUrl}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-1 min-h-11 w-full rounded border border-line bg-surface-2 px-3 py-2 font-mono text-sm text-ink"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton value={dealUrl} label="Copy link" copiedLabel="Link copied" className={buttonSecondary} />
        <a href={whatsappUrl} target="_blank" rel="noreferrer" className={buttonSecondary}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Share on WhatsApp
        </a>
        <Link to={dealPath} className={buttonPrimary}>
          Open deal page
        </Link>
      </div>

      <p className="mt-3 text-sm text-muted">
        Transaction:{" "}
        <a
          href={explorerTxUrl(config, txHash)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 break-all font-mono text-xs text-brand underline underline-offset-2"
        >
          {txHash}
          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}
