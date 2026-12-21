import { AlertCircle } from "lucide-react";

import { Logo } from "@/components/Logo";
import { cardClass } from "@/lib/styles";

export function ConfigError({ missing, invalid }: { missing: string[]; invalid: string[] }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className={`${cardClass} w-full max-w-xl p-6`}>
        <div className="flex items-center gap-2.5">
          <Logo className="h-8 w-8" />
          <span className="text-lg font-bold">Escrowa</span>
        </div>
        <div className="mt-5 flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
          <div>
            <h1 className="text-xl font-semibold">Configuration needed</h1>
            <p className="mt-1 text-sm text-muted">
              The web app is missing required public testnet settings. Copy{" "}
              <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-xs">.env.example</code> to{" "}
              <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-xs">.env</code> in the repository
              root (or set these variables in your host) and rebuild or restart the dev server.
            </p>
          </div>
        </div>

        {missing.length > 0 ? (
          <div className="mt-4">
            <h2 className="text-sm font-semibold text-ink">Missing variables</h2>
            <ul className="mt-1 space-y-1 font-mono text-xs text-danger">
              {missing.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {invalid.length > 0 ? (
          <div className="mt-4">
            <h2 className="text-sm font-semibold text-ink">Invalid values</h2>
            <ul className="mt-1 space-y-1 font-mono text-xs text-danger">
              {invalid.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className="mt-5 text-sm text-muted">
          These are public testnet values, never secret keys. See the README for the full list of required
          environment variables.
        </p>
      </div>
    </div>
  );
}
