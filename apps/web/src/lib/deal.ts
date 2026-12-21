import type { DealStatus } from "./actions";

export interface NormalizedDeal {
  id: bigint;
  seller: string;
  buyer: string | null;
  arbiter: string;
  token: string;
  amount: bigint;
  title: string;
  shipWindowSecs: number;
  confirmWindowSecs: number;
  fundedAt: number;
  shippedAt: number;
  disputedAt: number;
  status: DealStatus;
  feeBps: number;
}

export interface TimelineStep {
  label: string;
  state: "complete" | "current" | "upcoming";
}

const STATUSES: DealStatus[] = [
  "Open",
  "Funded",
  "Shipped",
  "Disputed",
  "Released",
  "Refunded",
  "Resolved",
  "Cancelled",
];

export function statusTag(value: unknown): DealStatus {
  if (typeof value === "string" && STATUSES.includes(value as DealStatus)) {
    return value as DealStatus;
  }
  if (typeof value === "object" && value !== null && "tag" in value) {
    const tag = (value as { tag?: unknown }).tag;
    if (typeof tag === "string" && STATUSES.includes(tag as DealStatus)) {
      return tag as DealStatus;
    }
  }
  throw new Error("Unknown deal status");
}

export function parseDealId(value: string | undefined | null): bigint | null {
  if (!value || !/^\d+$/.test(value)) return null;
  try {
    const id = BigInt(value);
    return id > 0n ? id : null;
  } catch {
    return null;
  }
}

function asBigInt(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" || typeof value === "string") return BigInt(value);
  return 0n;
}

function asNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string") return Number(value);
  return 0;
}

export function normalizeDeal(raw: unknown): NormalizedDeal {
  const deal = raw as Record<string, unknown>;
  return {
    id: asBigInt(deal.id),
    seller: String(deal.seller ?? ""),
    buyer: deal.buyer == null || deal.buyer === "" ? null : String(deal.buyer),
    arbiter: String(deal.arbiter ?? ""),
    token: String(deal.token ?? ""),
    amount: asBigInt(deal.amount),
    title: String(deal.title ?? ""),
    shipWindowSecs: asNumber(deal.ship_window_secs),
    confirmWindowSecs: asNumber(deal.confirm_window_secs),
    fundedAt: asNumber(deal.funded_at),
    shippedAt: asNumber(deal.shipped_at),
    disputedAt: asNumber(deal.disputed_at),
    status: statusTag(deal.status),
    feeBps: asNumber(deal.fee_bps),
  };
}

function stepsFor(labels: string[], currentIndex: number, terminal = false): TimelineStep[] {
  return labels.map((label, index) => ({
    label,
    state:
      index < currentIndex || (terminal && index === currentIndex)
        ? "complete"
        : index === currentIndex
          ? "current"
          : "upcoming",
  }));
}

export function timelineForDeal(deal: Pick<NormalizedDeal, "status">): TimelineStep[] {
  switch (deal.status) {
    case "Open":
      return stepsFor(["Created", "Funded", "Shipped", "Released"], 0);
    case "Funded":
      return stepsFor(["Created", "Funded", "Shipped", "Released"], 1);
    case "Shipped":
      return stepsFor(["Created", "Funded", "Shipped", "Released"], 2);
    case "Released":
      return stepsFor(["Created", "Funded", "Shipped", "Released"], 3, true);
    case "Refunded":
      return stepsFor(["Created", "Funded", "Refunded"], 2, true);
    case "Cancelled":
      return stepsFor(["Created", "Cancelled"], 1, true);
    case "Disputed":
      return stepsFor(["Created", "Funded", "Shipped", "Disputed", "Resolved"], 3);
    case "Resolved":
      return stepsFor(["Created", "Funded", "Shipped", "Disputed", "Resolved"], 4, true);
  }
}
