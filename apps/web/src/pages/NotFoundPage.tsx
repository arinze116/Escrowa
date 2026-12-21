import { Link } from "react-router-dom";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";

export function NotFoundPage() {
  useDocumentTitle("Page not found");

  return (
    <div className="mx-auto max-w-xl">
      <div className={`${cardClass} p-6 text-center sm:p-8`}>
        <p className="font-mono text-sm font-semibold text-brand">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">We couldn&apos;t find that page</h1>
        <p className="mx-auto mt-2 max-w-[44ch] text-muted">
          The link may be mistyped, or the page may have moved. You can head back home or open the demo deals.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/" className={buttonPrimary}>
            Go home
          </Link>
          <Link to="/demo" className={buttonSecondary}>
            See demo deals
          </Link>
        </div>
      </div>
    </div>
  );
}
