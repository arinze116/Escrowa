export const CONTRACT_ERROR_NAMES: Record<number, string> = {
  1: "NotInitialized",
  2: "AlreadyInitialized",
  3: "InvalidAmount",
  4: "InvalidWindow",
  5: "InvalidFee",
  6: "TitleTooLong",
  7: "DealNotFound",
  8: "InvalidStatus",
  9: "Unauthorized",
  10: "BuyerMismatch",
  11: "SameParty",
  12: "TooEarly",
  13: "TooLate",
  14: "IndexFull",
  15: "MathOverflow",
};

export const CONTRACT_ERROR_MESSAGES: Record<number, string> = {
  1: "This escrow service isn't ready yet. Try again shortly.",
  2: "This escrow service has already been set up.",
  3: "Enter an amount greater than zero.",
  4: "Choose a ship and confirm window between 1 minute and 30 days.",
  5: "The platform fee setting isn't valid.",
  6: "The deal title is too long. Keep it to 80 characters or fewer.",
  7: "We couldn't find this deal. Check the link or ask the seller for a new one.",
  8: "This deal has already moved on and can't take that action.",
  9: "This wallet isn't allowed to do that for this deal.",
  10: "This deal is reserved for a different buyer.",
  11: "The seller, buyer, and arbiter must each use a different wallet.",
  12: "It's too early for that action. Wait for the timer to finish.",
  13: "It's too late for that action. The time window has closed.",
  14: "This wallet has reached the limit of 200 deals.",
  15: "That amount is too large to calculate safely. Use a smaller amount.",
};

const NAME_TO_CODE = new Map(
  Object.entries(CONTRACT_ERROR_NAMES).map(([code, name]) => [name, Number(code)]),
);

export type MappedErrorKind =
  | "contract"
  | "insufficient_balance"
  | "missing_trustline"
  | "wallet"
  | "network"
  | "unknown";

export interface MappedError {
  kind: MappedErrorKind;
  code?: number;
  message: string;
}

export function getContractErrorMessage(code: number): string {
  return CONTRACT_ERROR_MESSAGES[code] ?? "The escrow service rejected that request. Please try again.";
}

function parseFromString(value: string): number | null {
  const contractMatch = value.match(/Error\(Contract,\s*#(\d+)\)/i);
  if (contractMatch) return Number(contractMatch[1]);

  const trimmed = value.trim().replace(/^.*EscrowError::/, "").replace(/["'.,;:]+$/, "");
  const code = NAME_TO_CODE.get(trimmed);
  if (code !== undefined) return code;

  const nameMatch = value.match(/\b(?:EscrowError::)?(NotInitialized|AlreadyInitialized|InvalidAmount|InvalidWindow|InvalidFee|TitleTooLong|DealNotFound|InvalidStatus|Unauthorized|BuyerMismatch|SameParty|TooEarly|TooLate|IndexFull|MathOverflow)\b/);
  if (nameMatch) return NAME_TO_CODE.get(nameMatch[1]) ?? null;
  return null;
}

export function parseContractErrorCode(value: unknown): number | null {
  if (typeof value === "string") return parseFromString(value);
  if (value instanceof Error) {
    return parseFromString(value.message) ?? parseContractErrorCode(value.cause);
  }
  if (typeof value === "object" && value !== null) {
    const record = value as { message?: unknown; cause?: unknown };
    if (typeof record.message === "string") {
      const fromMessage = parseFromString(record.message);
      if (fromMessage !== null) return fromMessage;
    }
    if (record.cause !== undefined) return parseContractErrorCode(record.cause);
  }
  return null;
}

export function mapContractError(
  code: number,
  source: "escrow" | "token",
): MappedError {
  if (source === "token") {
    if (code === 10) {
      return {
        kind: "insufficient_balance",
        code,
        message: "Your wallet doesn't have enough testnet XLM to cover this payment. Add testnet XLM with Friendbot and try again.",
      };
    }
    if (code === 13) {
      return {
        kind: "missing_trustline",
        code,
        message: "This token needs a trustline before it can be used. Add one in your wallet and try again.",
      };
    }
    if (code === 14) {
      return {
        kind: "insufficient_balance",
        code,
        message: "Your wallet doesn't have enough testnet XLM to cover the account reserve.",
      };
    }
    return {
      kind: "contract",
      code,
      message: "The test token rejected that payment. Check your balance and try again.",
    };
  }

  return {
    kind: "contract",
    code,
    message: getContractErrorMessage(code),
  };
}

function errorText(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) {
    return [error.message, error.cause ? errorText(error.cause) : ""].filter(Boolean).join(" ");
  }
  if (typeof error === "object" && error !== null) {
    const record = error as { message?: unknown; cause?: unknown };
    return [typeof record.message === "string" ? record.message : "", record.cause ? errorText(record.cause) : ""]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

export function mapError(
  error: unknown,
  options: { source?: "escrow" | "token" } = {},
): MappedError {
  const text = errorText(error);
  const code = parseContractErrorCode(error);

  if (
    /user rejected|rejected this request|request was rejected|declined the request/i.test(text) ||
    (typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === -4)
  ) {
    return { kind: "wallet", message: "You cancelled the wallet request. Nothing was sent." };
  }

  if (/trustline/i.test(text)) {
    return {
      kind: "missing_trustline",
      message: "This token needs a trustline before it can be used. Add one in your wallet and try again.",
    };
  }

  if (
    /insufficient|balance is not sufficient|not enough (xlm|balance)|enough balance|underfunded/i.test(text) ||
    (code === 10 && options.source === "token")
  ) {
    return {
      kind: "insufficient_balance",
      code: code ?? undefined,
      message: "Your wallet doesn't have enough testnet XLM. Add testnet XLM with Friendbot and try again.",
    };
  }

  if (code !== null) {
    const source = options.source ?? (/token|asset contract|sac/i.test(text) ? "token" : "escrow");
    return mapContractError(code, source);
  }

  if (/failed to fetch|fetch failed|networkerror|network error|econnrefused|timed out|timeout|rpc/i.test(text)) {
    return {
      kind: "network",
      message: "We couldn't reach the Stellar testnet. Check your connection and try again.",
    };
  }

  return {
    kind: "unknown",
    message: "Something went wrong. Please try again.",
  };
}
