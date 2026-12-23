import { ArrowRight, ChevronDown, FlaskConical, Loader2, RotateCcw, ShieldCheck, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { ErrorAlert } from "@/components/ErrorAlert";
import { ShareReceipt } from "@/components/ShareReceipt";
import { TxStatus } from "@/components/TxStatus";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { formatBps, formatStroops, formatXlm, parseXlmToStroops, splitPayout } from "@/lib/amounts";
import { formatWindow } from "@/lib/countdown";
import { mapError, type MappedError } from "@/lib/errors";
import {
  buttonPrimary,
  buttonQuiet,
  buttonSecondary,
  cardClass,
  errorTextClass,
  helperClass,
  inputClass,
  labelClass,
} from "@/lib/styles";
import {
  getBrowserStorage,
  saveStoredHistory,
  submitCreateDeal,
  toAppError,
  type TxProgress,
} from "@/lib/transactions";
import { validateCreateDeal } from "@/lib/validation";
import { shortenAddress } from "@/lib/wallet";

const FEE_BPS = 100;

const DEMO_PRESETS = [
  { label: "1 min", secs: 60 },
  { label: "2 min", secs: 120 },
] as const;

const REAL_PRESETS = [
  { label: "1 day", secs: 86_400 },
  { label: "7 days", secs: 604_800 },
] as const;

const FIELD_ORDER = [
  "title",
  "amountXlm",
  "shipWindowSecs",
  "confirmWindowSecs",
  "buyerAddress",
  "arbiterAddress",
  "sellerAddress",
] as const;

const FIELD_IDS: Record<(typeof FIELD_ORDER)[number], string> = {
  title: "create-title",
  amountXlm: "create-amount",
  shipWindowSecs: "create-ship-window",
  confirmWindowSecs: "create-confirm-window",
  buyerAddress: "create-buyer",
  arbiterAddress: "create-arbiter",
  sellerAddress: "create-connect",
};

function FormSectionLabel({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[11px] text-muted">{number}</span>
      <span className="h-px w-6 bg-line" aria-hidden="true" />
      <h2 className="text-[11px] font-medium uppercase tracking-[0.8px] text-muted">{title}</h2>
    </div>
  );
}

function WindowPicker({
  id,
  legend,
  helper,
  value,
  presets,
  onChange,
  error,
  errorId,
}: {
  id: string;
  legend: string;
  helper: string;
  value: number;
  presets: readonly { label: string; secs: number }[];
  onChange: (secs: number) => void;
  error?: string;
  errorId: string;
}) {
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className={labelClass}>{legend}</legend>
      <p className={helperClass}>{helper}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {presets.map((preset, index) => {
          const selected = value === preset.secs;
          return (
            <button
              key={preset.secs}
              id={index === 0 ? id : undefined}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(preset.secs)}
              className={`min-h-11 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                selected
                  ? "border-mist bg-mist text-iron"
                  : "border-line bg-surface-2 text-muted hover:border-[#4b4c4e] hover:text-ink"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2.5 font-mono text-[11px] text-muted">
        Selected: <span className="text-mist">{formatWindow(value)}</span>
      </p>
      {error ? (
        <p id={errorId} className={errorTextClass} role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function CreatePage() {
  useDocumentTitle("Create a deal");
  const config = useConfig();
  const { address, isCorrectNetwork, isConnecting, connect, refreshNetwork, signTransaction } = useWallet();

  const [title, setTitle] = useState("");
  const [amountXlm, setAmountXlm] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [arbiterAddress, setArbiterAddress] = useState(config.arbiterAddress);
  const [demoTiming, setDemoTiming] = useState(true);
  const [shipWindowSecs, setShipWindowSecs] = useState<number>(DEMO_PRESETS[0].secs);
  const [confirmWindowSecs, setConfirmWindowSecs] = useState<number>(DEMO_PRESETS[0].secs);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<MappedError | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [progress, setProgress] = useState<TxProgress | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{
    dealId: bigint;
    title: string;
    amountStroops: bigint;
    txHash: string;
  } | null>(null);

  const presets = demoTiming ? DEMO_PRESETS : REAL_PRESETS;
  const parsedAmount = parseXlmToStroops(amountXlm);
  const validAmount = parsedAmount.ok && parsedAmount.stroops > 0n ? parsedAmount.stroops : null;

  function clearError(key: string) {
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function handleDemoTimingToggle(checked: boolean) {
    setDemoTiming(checked);
    const nextPresets = checked ? DEMO_PRESETS : REAL_PRESETS;
    setShipWindowSecs(nextPresets[0].secs);
    setConfirmWindowSecs(nextPresets[0].secs);
    clearError("shipWindowSecs");
    clearError("confirmWindowSecs");
  }

  async function handleConnect() {
    setConnectError(null);
    try {
      await connect();
    } catch (err) {
      setConnectError(mapError(err).message);
    }
  }

  function focusFirstError(fieldErrors: Record<string, string>) {
    const first = FIELD_ORDER.find((key) => fieldErrors[key]);
    if (!first) return;
    const targetId = FIELD_IDS[first];
    window.requestAnimationFrame(() => document.getElementById(targetId)?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!address) {
      setFormError({ kind: "wallet", message: "Connect your wallet before creating a deal." });
      return;
    }
    if (!isCorrectNetwork) {
      setFormError({
        kind: "wallet",
        message: "Switch your wallet to Stellar Testnet before creating a deal.",
      });
      return;
    }

    const validation = validateCreateDeal({
      title,
      amountXlm,
      shipWindowSecs,
      confirmWindowSecs,
      buyerAddress,
      arbiterAddress,
      sellerAddress: address,
    });

    if (!validation.ok || validation.amountStroops === undefined || !validation.arbiter) {
      setErrors(validation.errors);
      focusFirstError(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    setProgress({ stage: "building" });

    try {
      const cleanTitle = title.trim();
      const result = await submitCreateDeal(
        config,
        { address, signTransaction },
        {
          seller: address,
          buyer: validation.buyer ?? null,
          arbiter: validation.arbiter,
          amount: validation.amountStroops,
          title: cleanTitle,
          shipWindowSecs,
          confirmWindowSecs,
        },
        { onProgress: (next) => setProgress(next) },
      );

      saveStoredHistory(getBrowserStorage(), config.contractId, result.dealId, {
        hash: result.hash,
        action: "deal_created",
        label: "Deal created",
      });

      setReceipt({
        dealId: result.dealId,
        title: cleanTitle,
        amountStroops: validation.amountStroops,
        txHash: result.hash,
      });
      setProgress({ stage: "success", hash: result.hash });
    } catch (err) {
      const appError = toAppError(err, config);
      setFormError(appError.mapped);
      setProgress(null);
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setReceipt(null);
    setTitle("");
    setAmountXlm("");
    setBuyerAddress("");
    setArbiterAddress(config.arbiterAddress);
    setDemoTiming(true);
    setShipWindowSecs(DEMO_PRESETS[0].secs);
    setConfirmWindowSecs(DEMO_PRESETS[0].secs);
    setErrors({});
    setFormError(null);
    setProgress(null);
  }

  if (receipt) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <ShareReceipt
          dealId={receipt.dealId}
          title={receipt.title}
          amountStroops={receipt.amountStroops}
          txHash={receipt.txHash}
        />
        <TxStatus progress={progress} error={null} txHash={receipt.txHash} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={resetForm} className={`${buttonPrimary} w-full sm:w-auto`}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Create another deal
          </button>
          <Link to="/dashboard" className={`${buttonSecondary} w-full sm:w-auto`}>
            View dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 max-w-[680px]">
        <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.8px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          Seller checkout link
        </p>
        <h1 className="mt-4 text-[clamp(2.25rem,6vw,3rem)] font-normal leading-[1.08] tracking-[-0.04em] text-white">
          Create a deal
        </h1>
        <p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">
          Set the price and delivery windows. You&apos;ll get a shareable link your buyer can open to pay safely.
        </p>
      </div>

      <div className="space-y-5">
        {address ? (
          <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5`}>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">Creating as the seller</p>
              <p className="mt-1 font-mono text-[13px] text-mist">{shortenAddress(address, 6, 6)}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                isCorrectNetwork
                  ? "border-success/20 bg-success-soft text-success"
                  : "border-brand/30 bg-ember text-[#ffc2c2]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isCorrectNetwork ? "Testnet ready" : "Wrong network"}
            </span>
          </div>
        ) : (
          <div className={`${cardClass} p-5`}>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-mist">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[16px] font-medium text-white">Connect your wallet to create a deal</h2>
                <p className="mt-1 text-[13px] leading-5 text-muted">
                  You&apos;ll be the seller. Your wallet will ask you to approve the deal before it is sent.
                </p>
              </div>
            </div>
            {connectError ? (
              <ErrorAlert className="mt-3">{connectError}</ErrorAlert>
            ) : null}
            <button
              id="create-connect"
              type="button"
              onClick={() => void handleConnect()}
              disabled={isConnecting}
              className={`${buttonPrimary} mt-3 w-full sm:w-auto`}
            >
              {isConnecting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Wallet className="h-4 w-4" aria-hidden="true" />
              )}
              {isConnecting ? "Waiting for wallet approval…" : "Connect wallet"}
            </button>
          </div>
        )}

        {address && !isCorrectNetwork ? (
          <ErrorAlert
            kind="warning"
            title="Switch your wallet to Stellar Testnet"
            action={
              <button type="button" onClick={() => void refreshNetwork()} className={buttonSecondary}>
                Check network again
              </button>
            }
          >
            Escrowa runs on Stellar Testnet only. Switch the network in your wallet, then check again.
          </ErrorAlert>
        ) : null}

        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="card-raised space-y-7 p-5 sm:p-8">
          <section className="space-y-5">
            <FormSectionLabel number="01" title="Deal basics" />
          <div>
            <label htmlFor="create-title" className={labelClass}>
              What are you selling?
            </label>
            <p className={helperClass}>A short description your buyer will recognise, like “Handmade leather bag”.</p>
            <input
              id="create-title"
              name="title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                clearError("title");
              }}
              placeholder="Handmade leather bag"
              autoComplete="off"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "create-title-error" : undefined}
              className={`${inputClass} mt-2`}
            />
            {errors.title ? (
              <p id="create-title-error" className={errorTextClass} role="alert">
                {errors.title}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="create-amount" className={labelClass}>
              Price in XLM
            </label>
            <p className={helperClass}>The buyer pays this amount. It stays held safely until delivery is confirmed.</p>
            <div className="relative mt-2">
              <input
                id="create-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                value={amountXlm}
                onChange={(event) => {
                  setAmountXlm(event.target.value);
                  clearError("amountXlm");
                }}
                placeholder="25"
                autoComplete="off"
                aria-invalid={Boolean(errors.amountXlm)}
                aria-describedby={errors.amountXlm ? "create-amount-error" : "create-amount-preview"}
                className={`${inputClass} pr-16 font-mono`}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                XLM
              </span>
            </div>
            {errors.amountXlm ? (
              <p id="create-amount-error" className={errorTextClass} role="alert">
                {errors.amountXlm}
              </p>
            ) : validAmount !== null ? (
              <p id="create-amount-preview" className={helperClass}>
                {formatStroops(validAmount)} · seller receives{" "}
                {formatXlm(splitPayout(validAmount, FEE_BPS).sellerAmount)} after the {formatBps(FEE_BPS)} fee
              </p>
            ) : null}
          </div>
          </section>

          <section className="border-t border-line pt-7">
            <FormSectionLabel number="02" title="Timing" />
            <div className="mt-4 rounded-xl border border-line bg-surface-2 p-4 sm:p-5">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="flex items-center gap-2 text-[14px] font-medium text-white">
                  <FlaskConical className="h-4 w-4 text-muted" aria-hidden="true" />
                  Demo timing
                </span>
                <span className="mt-1 block text-[13px] leading-5 text-muted">
                  Use 1–2 minute windows so you can test countdowns and timeouts quickly. Turn off for realistic
                  1-day or 7-day windows.
                </span>
              </span>
              <span className="relative mt-0.5 inline-flex shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={demoTiming}
                  onChange={(event) => handleDemoTimingToggle(event.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="h-6 w-11 rounded-full border border-line bg-graphite transition-colors peer-checked:border-mist peer-checked:bg-mist peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mist"
                />
                <span
                  aria-hidden="true"
                  className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-muted transition-transform peer-checked:translate-x-5 peer-checked:bg-surface"
                />
              </span>
            </label>

            <div className="mt-6 grid gap-6 border-t border-line pt-5 sm:grid-cols-2">
              <WindowPicker
                id="create-ship-window"
                legend="Ship window"
                helper="How long the seller has to ship after the buyer pays."
                value={shipWindowSecs}
                presets={presets}
                onChange={(secs) => {
                  setShipWindowSecs(secs);
                  clearError("shipWindowSecs");
                }}
                error={errors.shipWindowSecs}
                errorId="create-ship-error"
              />
              <WindowPicker
                id="create-confirm-window"
                legend="Confirm window"
                helper="How long the buyer has to confirm delivery or open a dispute."
                value={confirmWindowSecs}
                presets={presets}
                onChange={(secs) => {
                  setConfirmWindowSecs(secs);
                  clearError("confirmWindowSecs");
                }}
                error={errors.confirmWindowSecs}
                errorId="create-confirm-error"
              />
            </div>
            </div>
          </section>

          <section className="border-t border-line pt-7">
            <FormSectionLabel number="03" title="Buyer and arbiter" />
            <div className="mt-5 space-y-5">
          <div>
            <label htmlFor="create-buyer" className={labelClass}>
              Reserve for a buyer wallet <span className="font-normal text-muted">(optional)</span>
            </label>
            <p className={helperClass}>
              Leave this blank so anyone with the link can pay. Paste a Stellar address to reserve the deal for one
              buyer.
            </p>
            <input
              id="create-buyer"
              name="buyer"
              type="text"
              value={buyerAddress}
              onChange={(event) => {
                setBuyerAddress(event.target.value);
                clearError("buyerAddress");
              }}
              placeholder="G… (optional)"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errors.buyerAddress)}
              aria-describedby={errors.buyerAddress ? "create-buyer-error" : undefined}
              className={`${inputClass} mt-2 font-mono text-sm`}
            />
            {errors.buyerAddress ? (
              <p id="create-buyer-error" className={errorTextClass} role="alert">
                {errors.buyerAddress}
              </p>
            ) : null}
          </div>

          <details className="overflow-hidden rounded-xl border border-line bg-surface-2/50">
            <summary className="flex min-h-11 items-center justify-between gap-2 px-4 py-3 text-[13px] font-medium text-mist">
              Advanced: arbiter
              <ChevronDown className="details-chevron h-4 w-4 text-muted transition-transform" aria-hidden="true" />
            </summary>
            <div className="border-t border-line p-4 sm:p-5">
              <label htmlFor="create-arbiter" className={labelClass}>
                Arbiter wallet
              </label>
              <p className={helperClass}>
                The arbiter only steps in if a dispute is opened. The default is the Escrowa demo arbiter.
              </p>
              <input
                id="create-arbiter"
                name="arbiter"
                type="text"
                value={arbiterAddress}
                onChange={(event) => {
                  setArbiterAddress(event.target.value);
                  clearError("arbiterAddress");
                }}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(errors.arbiterAddress)}
                aria-describedby={errors.arbiterAddress ? "create-arbiter-error" : undefined}
                className={`${inputClass} mt-2 font-mono text-sm`}
              />
              {errors.arbiterAddress ? (
                <p id="create-arbiter-error" className={errorTextClass} role="alert">
                  {errors.arbiterAddress}
                </p>
              ) : null}
              {arbiterAddress !== config.arbiterAddress ? (
                <button
                  type="button"
                  onClick={() => {
                    setArbiterAddress(config.arbiterAddress);
                    clearError("arbiterAddress");
                  }}
                  className={`${buttonQuiet} mt-2 px-0`}
                >
                  Use the demo arbiter
                </button>
              ) : null}
            </div>
          </details>
            </div>
          </section>

          <section className="border-t border-line pt-7">
            <FormSectionLabel number="04" title="Review" />
            <div className="mt-4 rounded-xl border border-line bg-surface-2 p-4 text-[13px] leading-6 text-muted sm:p-5">
            <p className="font-medium text-white">How the money moves</p>
            <ul className="mt-2 space-y-1.5">
              <li>· The buyer&apos;s payment is held safely by the deal until delivery is confirmed.</li>
              <li>· The seller receives the amount minus the {formatBps(FEE_BPS)} fee when the buyer confirms or the confirm window passes.</li>
              <li>· If the seller never ships, the buyer gets a full refund. A dispute lets the arbiter decide.</li>
            </ul>
            </div>

          <TxStatus progress={progress} error={formError} />

          <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={submitting || !address || !isCorrectNetwork}
              className={`${buttonPrimary} w-full sm:w-auto`}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
              {submitting ? "Creating deal…" : "Create deal and get link"}
            </button>
            {!address ? (
              <p className="text-[13px] text-muted">Connect your wallet above to create the deal.</p>
            ) : !isCorrectNetwork ? (
              <p className="text-[13px] text-danger">Switch your wallet to Testnet to create the deal.</p>
            ) : (
              <p className="text-[13px] text-muted">Your wallet will ask you to approve this transaction.</p>
            )}
          </div>
          </section>
        </form>
      </div>
    </div>
  );
}
