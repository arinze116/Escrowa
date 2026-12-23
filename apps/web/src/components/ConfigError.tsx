import { Logo } from "@/components/Logo";

export function ConfigError({ missing, invalid }: { missing: string[]; invalid: string[] }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="w-full max-w-xl border-t border-line pt-8">
        <div className="flex items-center gap-2.5">
          <Logo className="h-7 w-7" />
          <span className="text-lg font-semibold tracking-[-0.02em] text-white">Escrowa</span>
        </div>
        <h1 className="type-h2 mt-6 text-white">Configuration needed</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          The web app is missing required public testnet settings. Copy{" "}
          <code className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-mist">.env.example</code> to{" "}
          <code className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-mist">.env</code> in the
          repository root (or set these variables in your host) and rebuild or restart the dev server.
        </p>

        {missing.length > 0 ? (
          <div className="mt-5">
            <h2 className="type-label text-muted">Missing variables</h2>
            <ul className="mt-2 space-y-1 font-mono text-xs text-danger">
              {missing.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {invalid.length > 0 ? (
          <div className="mt-4">
            <h2 className="type-label text-muted">Invalid values</h2>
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
