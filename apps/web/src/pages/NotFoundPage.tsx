import { Link } from "react-router-dom";

import { Logo } from "@/components/Logo";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { buttonPrimary, buttonSecondary } from "@/lib/styles";

export function NotFoundPage() {
  useDocumentTitle("Page not found");

  return (
    <div className="mx-auto flex max-w-xl flex-col justify-center py-10 sm:py-20">
      <Logo className="h-8 w-8" />
      <p className="type-mono mt-6 text-muted">404</p>
      <h1 className="type-h2 mt-2 text-white">We couldn&apos;t find that page</h1>
      <p className="type-small mt-3 max-w-[44ch] text-muted">
        The link may be mistyped, or the page may have moved. You can head back home or open the demo deals.
      </p>
      <div className="mt-7 flex flex-col gap-2 sm:flex-row">
        <Link to="/" className={`${buttonPrimary} w-full sm:w-auto`}>
          Go home
        </Link>
        <Link to="/demo" className={`${buttonSecondary} w-full sm:w-auto`}>
          See demo deals
        </Link>
      </div>
    </div>
  );
}
