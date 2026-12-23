import { AlertCircle } from "lucide-react";

import { Logo } from "@/components/Logo";

export function ConfigError({ missing, invalid }: { missing: string[]; invalid: string[] }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="card-raised w-full max-w-xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <Logo className="h-8 w-8" />
          <span className="text-lg font-medium tracking-[-0.02em] text-white">Escrowa</span>
        </div>
        <div className="mt-6 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-ember text-[#ffc2c2]">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-medium tracking-[-0.02em] text-white">Configuration needed</h1>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              The web app is missing required public testnet settings. Copy{" "}
              <code className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-mist">.env.example</code> to{" "}
              <code className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-mist">.env</code> in the
              repository root (or set these variables in your host) and rebuild or restart the dev server.
            </p>
          </div>
        </div>

        {missing.length > 0 ? (
          <div className="mt-5 rounded-xl border border-line bg-surface-2 p-4">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">Missing variables</h2>
            <ul className="mt-2 space-y-1 font-mono text-xs text-danger">
              {missing.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {invalid.length > 0 ? (
          <div className="mt-4 rounded-xl border border-line bg-surface-2 p-4">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">Invalid values</h2>
            <ul className="mt-2 space-y-1 font-mono text-xs text-danger">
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
