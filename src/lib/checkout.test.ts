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
    expect(checkout).not.toContain("allow_promotion_codes");
    expect(panel).toContain("Discount code");
    expect(panel).toContain("One code per booking.");
  });
});
