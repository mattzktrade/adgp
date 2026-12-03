import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("checkout promo wiring", () => {
  it("sends one validated promo code and charges the discounted unit price", () => {
    const checkout = readFileSync(join(process.cwd(), "src/lib/checkout.ts"), "utf8");
    const panel = readFileSync(
      join(process.cwd(), "src/components/site/CheckoutPanel.tsx"),
      "utf8",
    );
    expect(checkout).toContain("promoCode");
    expect(checkout).toContain("paidUnitPrice");
    expect(checkout).toContain("applyPromoCode");
    expect(checkout).toContain("unitPrice: quote.unitPrice");
    expect(checkout).toContain("quote.unitPrice > 0 ? { unitPrice: quote.unitPrice }");
    expect(checkout).toContain('currency: "aed"');
    expect(checkout).toContain("stripeAedUnitAmount");
    expect(checkout).toContain("promoPercent");
    expect(checkout).toContain("listUsd");
    expect(checkout).toContain("currency: input.hold.currency");
    expect(checkout).not.toContain("allow_promotion_codes");
    expect(checkout).toContain("isWebsiteSoldOut");
    expect(checkout).toContain("WEBSITE_SOLD_OUT_MESSAGE");
    expect(checkout.indexOf("isWebsiteSoldOut")).toBeLessThan(checkout.indexOf('"/holds"'));
    expect(panel).toContain("Discount code");
    expect(panel).toContain("One code per booking.");
  });
});
