import { describe, expect, it } from "vitest";

import { buildDealUrl, buildWhatsAppShareUrl } from "./share";

describe("share helpers", () => {
  it("builds a stable deal URL", () => {
    expect(buildDealUrl("https://escrowa.vercel.app", 12n)).toBe(
      "https://escrowa.vercel.app/deal/12",
    );
    expect(buildDealUrl("https://escrowa.vercel.app/", "7")).toBe(
      "https://escrowa.vercel.app/deal/7",
    );
  });

  it("builds an encoded WhatsApp share link", () => {
    const url = buildWhatsAppShareUrl(
      "https://escrowa.vercel.app/deal/12",
      "Handmade bag",
      "5 XLM",
    );
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    const text = decodeURIComponent(url.split("text=")[1] ?? "");
    expect(text).toContain("Handmade bag");
    expect(text).toContain("5 XLM");
    expect(text).toContain("https://escrowa.vercel.app/deal/12");
    expect(text).toContain("Testnet");
  });
});
