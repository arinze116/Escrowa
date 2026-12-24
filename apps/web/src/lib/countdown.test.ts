import { describe, expect, it } from "vitest";

import {
  describeDeadline,
  formatCountdown,
  formatDateTime,
  formatWindow,
  isAfterDeadline,
  isDisputeWindowOpen,
  secondsRemaining,
} from "./countdown";

describe("countdown helpers", () => {
  it("formats countdowns at each scale and clamps negatives", () => {
    expect(formatCountdown(0)).toBe("0s");
    expect(formatCountdown(-5)).toBe("0s");
    expect(formatCountdown(1)).toBe("1s");
    expect(formatCountdown(59)).toBe("59s");
    expect(formatCountdown(60)).toBe("1m");
    expect(formatCountdown(61)).toBe("1m 1s");
    expect(formatCountdown(3600)).toBe("1h");
    expect(formatCountdown(3661)).toBe("1h 1m");
    expect(formatCountdown(86400)).toBe("1d");
    expect(formatCountdown(90061)).toBe("1d 1h");
  });

  it("formats window durations in plain language", () => {
    expect(formatWindow(60)).toBe("1 minute");
    expect(formatWindow(120)).toBe("2 minutes");
    expect(formatWindow(86400)).toBe("1 day");
    expect(formatWindow(259200)).toBe("3 days");
    expect(formatWindow(604800)).toBe("7 days");
    expect(formatWindow(2592000)).toBe("30 days");
    expect(formatWindow(90)).toBe("90 seconds");
  });

  it("uses strict boundaries for claim and refund actions", () => {
    expect(isAfterDeadline(99, 100)).toBe(false);
    expect(isAfterDeadline(100, 100)).toBe(false);
    expect(isAfterDeadline(101, 100)).toBe(true);
    expect(secondsRemaining(100, 100)).toBe(0);
    expect(secondsRemaining(101, 100)).toBe(0);
    expect(secondsRemaining(90, 100)).toBe(10);
  });

  it("uses the inclusive boundary for opening a dispute", () => {
    expect(isDisputeWindowOpen(99, 100)).toBe(true);
    expect(isDisputeWindowOpen(100, 100)).toBe(true);
    expect(isDisputeWindowOpen(101, 100)).toBe(false);
  });

  it("describes after-deadline and before-deadline states", () => {
    const opts = { locale: "en-US", timeZone: "UTC" };

    const waiting = describeDeadline(90, 100, "after", opts);
    expect(waiting.state).toBe("waiting");
    expect(waiting.remainingSeconds).toBe(10);
    expect(waiting.shortLabel).toMatch(/^Available after /);
    expect(waiting.shortLabel).toContain("10s");

    const atDeadline = describeDeadline(100, 100, "after", opts);
    expect(atDeadline.state).toBe("waiting");
    expect(atDeadline.shortLabel).toContain("0s");

    const available = describeDeadline(101, 100, "after", opts);
    expect(available.state).toBe("available");
    expect(available.shortLabel).toBe("Available now");

    const open = describeDeadline(90, 100, "before", opts);
    expect(open.state).toBe("available");
    expect(open.shortLabel).toBe("Closes in 10s");

    const exact = describeDeadline(100, 100, "before", opts);
    expect(exact.state).toBe("available");
    expect(exact.shortLabel).toBe("Closes now");

    const closed = describeDeadline(101, 100, "before", opts);
    expect(closed.state).toBe("closed");
    expect(closed.shortLabel).toMatch(/^Closed at /);
  });

  it("formats a deterministic date when a timezone is supplied", () => {
    expect(
      formatDateTime(0, { locale: "en-US", timeZone: "UTC" }),
    ).toMatch(/1970|Jan 1/);
  });
});
