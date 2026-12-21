const STROOPS_PER_XLM = 10_000_000n;
const MAX_I128 = (1n << 127n) - 1n;
const XLM_PATTERN = /^(?:\d+\.\d{1,7}|\d+|\.\d{1,7})$/;

export type ParseAmountResult =
  | { ok: true; stroops: bigint }
  | { ok: false; error: string };

export function parseXlmToStroops(xlm: string): ParseAmountResult {
  const trimmed = xlm.trim();
  if (!trimmed) {
    return { ok: false, error: "Enter an amount in XLM." };
  }
  if (!XLM_PATTERN.test(trimmed)) {
    if (/^\d+\.\d{8,}$/.test(trimmed)) {
      return { ok: false, error: "Use at most 7 decimal places." };
    }
    return {
      ok: false,
      error: "Enter a positive number with up to 7 decimal places.",
    };
  }

  const [wholePart, fractionalPart = ""] = trimmed.split(".");
  const whole = wholePart === "" ? 0n : BigInt(wholePart);
  const fraction = BigInt(fractionalPart.padEnd(7, "0"));
  const stroops = whole * STROOPS_PER_XLM + fraction;
  if (stroops > MAX_I128) {
    return { ok: false, error: "This amount is too large to handle safely." };
  }
  return { ok: true, stroops };
}

export function xlmToStroops(xlm: string): bigint {
  const result = parseXlmToStroops(xlm);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.stroops;
}

function addThousandsSeparators(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function stroopsToXlm(stroops: bigint): string {
  const negative = stroops < 0n;
  const absolute = negative ? -stroops : stroops;
  const whole = absolute / STROOPS_PER_XLM;
  const fraction = (absolute % STROOPS_PER_XLM).toString().padStart(7, "0");
  const trimmedFraction = fraction.replace(/0+$/, "");
  const body = trimmedFraction ? `${whole}.${trimmedFraction}` : whole.toString();
  return negative ? `-${body}` : body;
}

export function formatXlm(stroops: bigint): string {
  const negative = stroops < 0n;
  const absolute = negative ? -stroops : stroops;
  const whole = absolute / STROOPS_PER_XLM;
  const fraction = (absolute % STROOPS_PER_XLM).toString().padStart(7, "0").replace(/0+$/, "");
  const wholeLabel = addThousandsSeparators(whole.toString());
  const amount = fraction ? `${wholeLabel}.${fraction}` : wholeLabel;
  return `${negative ? "-" : ""}${amount} XLM`;
}

export function formatStroops(stroops: bigint): string {
  const negative = stroops < 0n;
  const absolute = negative ? -stroops : stroops;
  return `${negative ? "-" : ""}${addThousandsSeparators(absolute.toString())} stroops`;
}

export function calculateFee(amount: bigint, feeBps: number): bigint {
  if (!Number.isInteger(feeBps) || feeBps < 0) {
    throw new Error("Fee must be a non-negative whole number of basis points.");
  }
  return (amount * BigInt(feeBps)) / 10_000n;
}

export function splitPayout(
  amount: bigint,
  feeBps: number,
): { sellerAmount: bigint; feeAmount: bigint } {
  const feeAmount = calculateFee(amount, feeBps);
  return { sellerAmount: amount - feeAmount, feeAmount };
}

export function formatBps(bps: number): string {
  if (!Number.isInteger(bps) || bps < 0) {
    throw new Error("Basis points must be a non-negative whole number.");
  }
  const whole = Math.floor(bps / 100);
  const remainder = bps % 100;
  if (remainder === 0) {
    return `${whole}%`;
  }
  const fraction = remainder.toString().padStart(2, "0").replace(/0+$/, "");
  return `${whole}.${fraction}%`;
}
