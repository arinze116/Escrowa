export type DateFormatOptions = Intl.DateTimeFormatOptions & {
  locale?: string;
};

export function formatCountdown(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  if (total < 60) return `${total}s`;

  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const secs = total % 60;

  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
}

export function formatWindow(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  if (total > 0 && total % 86_400 === 0) {
    const days = total / 86_400;
    return days === 1 ? "1 day" : `${days} days`;
  }
  if (total > 0 && total % 3_600 === 0) {
    const hours = total / 3_600;
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }
  if (total > 0 && total % 60 === 0) {
    const minutes = total / 60;
    return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  }
  return total === 1 ? "1 second" : `${total} seconds`;
}

export function isAfterDeadline(nowSecs: number, deadlineSecs: number): boolean {
  return nowSecs > deadlineSecs;
}

export function isDisputeWindowOpen(nowSecs: number, deadlineSecs: number): boolean {
  return nowSecs <= deadlineSecs;
}

export function secondsRemaining(nowSecs: number, deadlineSecs: number): number {
  return Math.max(0, Math.floor(deadlineSecs - nowSecs));
}

export function formatDateTime(
  timestampSecs: number,
  opts: DateFormatOptions = {},
): string {
  const { locale = "en-US", ...formatOptions } = opts;
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    ...formatOptions,
  });
  return formatter.format(new Date(timestampSecs * 1_000));
}

export function describeDeadline(
  nowSecs: number,
  deadlineSecs: number,
  mode: "after" | "before",
  opts: DateFormatOptions = {},
): {
  state: "waiting" | "available" | "closed";
  remainingSeconds: number;
  shortLabel: string;
} {
  const remainingSeconds = secondsRemaining(nowSecs, deadlineSecs);
  const dateLabel = formatDateTime(deadlineSecs, opts);

  if (mode === "after") {
    if (isAfterDeadline(nowSecs, deadlineSecs)) {
      return { state: "available", remainingSeconds: 0, shortLabel: "Available now" };
    }
    return {
      state: "waiting",
      remainingSeconds,
      shortLabel: `Available after ${dateLabel} (${formatCountdown(remainingSeconds)})`,
    };
  }

  if (isDisputeWindowOpen(nowSecs, deadlineSecs)) {
    return {
      state: "available",
      remainingSeconds,
      shortLabel: remainingSeconds === 0 ? "Closes now" : `Closes in ${formatCountdown(remainingSeconds)}`,
    };
  }

  return {
    state: "closed",
    remainingSeconds: 0,
    shortLabel: `Closed at ${dateLabel}`,
  };
}
