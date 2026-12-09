import { describe, expect, it } from "vitest";

import { overlayForSlug, availabilityLabel, formatMoney, formatPresentment, formatPresentmentPaid, presentmentOverlay } from "@/lib/crm-catalog";
import type { CrmCatalogItem } from "@/lib/crm-client";
import {
  AED_PER_USD,
  isSaturdayOnlyWebsitePrice,
  presentmentPaidAed,
  SATURDAY_ONLY_LIST_AED,
  SATURDAY_ONLY_LIST_USD,
  stripeAedUnitAmount,
  toPresentment,
  usdToAed,
} from "@/lib/money";

const skybridgeFriday: CrmCatalogItem = {
  slug: "skybridge-terrace",
  day: "Friday",
  packageId: "abudhabi-skybridge-terrace-friday-2026",
  name: "Friday Skybridge Terrace",
  currency: "USD",
  unitPrice: 495,
  sellable: 12,
  buyable: true,
  reason: null,
};

describe("catalog overlay", () => {
  it("uses the 3-day weekend as the from-price when that day is buyable", () => {
    const overlay = overlayForSlug(
      [
        skybridgeFriday,
        { ...skybridgeFriday, day: "3-day weekend", unitPrice: 5500, packageId: "weekend" },
        { ...skybridgeFriday, day: "Sunday", unitPrice: 3500, packageId: "sun" },
      ],
      "skybridge-terrace",
    );
    expect(overlay.fromPrice).toBe(5500);
    expect(overlay.anyBuyable).toBe(true);
    expect(overlay.days).toHaveLength(3);
  });

  it("labels remaining seats without inventing a price", () => {
    expect(availabilityLabel(12, true)).toBe("Available");
    expect(availabilityLabel(4, true)).toBe("Only 4 left");
    expect(availabilityLabel(0, false)).toBe("Sold out");
    expect(formatMoney(495, "USD")).toContain("495");
    expect(formatMoney(420.75, "USD")).toContain("420.75");
  });

  it("converts USD catalog amounts to AED for public presentment only", () => {
    expect(AED_PER_USD).toBe(3.6725);
    expect(usdToAed(495)).toBe(1825);
    expect(usdToAed(175)).toBe(650);
    expect(usdToAed(200)).toBe(750);
    expect(usdToAed(420.75)).toBe(1550);
    expect(toPresentment(495, "USD")).toEqual({ amount: 1825, currency: "AED" });
    expect(toPresentment(1825, "AED")).toEqual({ amount: 1825, currency: "AED" });
    expect(stripeAedUnitAmount(495)).toBe(182500);
    expect(presentmentPaidAed(495, 495)).toBe(1825);
    expect(presentmentPaidAed(495, 175)).toBe(650);
    expect(presentmentPaidAed(495, 420.75, 15)).toBe(1551.25);
    expect(presentmentPaidAed(800, 680, 15)).toBe(2507.5);
    expect(stripeAedUnitAmount(175)).toBe(65000);
    expect(stripeAedUnitAmount(420.75, { listUsd: 495, percent: 15 })).toBe(155125);
    expect(stripeAedUnitAmount(680, { listUsd: 800, percent: 15 })).toBe(250750);
    expect(formatPresentment(495, "USD")).toContain("1,825");
    expect(formatPresentmentPaid(495, 420.75, 15)).toMatch(/1,551\.25/);
    expect(formatPresentmentPaid(495, 175)).toMatch(/650/);
    const overlay = presentmentOverlay(
      overlayForSlug(
        [
          skybridgeFriday,
          { ...skybridgeFriday, day: "3-day weekend", unitPrice: 5500, packageId: "weekend" },
        ],
        "skybridge-terrace",
      ),
    );
    expect(overlay.currency).toBe("AED");
    expect(overlay.fromPrice).toBe(usdToAed(5500));
    expect(overlay.days.find((day) => day.day === "Friday")?.sourceUnitPrice).toBe(495);
    expect(overlay.days.find((day) => day.day === "Friday")?.sourceCurrency).toBe("USD");
    expect(overlay.days.find((day) => day.day === "Friday")?.unitPrice).toBe(usdToAed(495));
  });

  it("sets Saturday Skybridge and Marsa Box to AED 3,500", () => {
    expect(isSaturdayOnlyWebsitePrice("skybridge-terrace", "Saturday")).toBe(true);
    expect(isSaturdayOnlyWebsitePrice("marsa-box", "Saturday")).toBe(true);
    expect(isSaturdayOnlyWebsitePrice("skybridge-terrace", "Sunday")).toBe(false);
    expect(isSaturdayOnlyWebsitePrice("velocity-terrace", "Saturday")).toBe(false);
    expect(usdToAed(SATURDAY_ONLY_LIST_USD)).toBe(SATURDAY_ONLY_LIST_AED);
    expect(stripeAedUnitAmount(SATURDAY_ONLY_LIST_USD)).toBe(SATURDAY_ONLY_LIST_AED * 100);

    const skybridgeSaturday: CrmCatalogItem = {
      ...skybridgeFriday,
      day: "Saturday",
      packageId: "abudhabi-skybridge-terrace-saturday-2026",
      name: "Saturday Skybridge Terrace",
      unitPrice: 1500,
    };
    const marsaSaturday: CrmCatalogItem = {
      ...skybridgeFriday,
      slug: "marsa-box",
      day: "Saturday",
      packageId: "abudhabi-marsa-box-saturday-2026",
      name: "Saturday Marsa Box by ZK",
      unitPrice: 1500,
    };

    const skybridge = presentmentOverlay(overlayForSlug([skybridgeSaturday], "skybridge-terrace"));
    const marsa = presentmentOverlay(overlayForSlug([marsaSaturday], "marsa-box"));
    expect(skybridge.days[0]?.sourceUnitPrice).toBe(SATURDAY_ONLY_LIST_USD);
    expect(marsa.days[0]?.sourceUnitPrice).toBe(SATURDAY_ONLY_LIST_USD);
    expect(skybridge.days[0]?.unitPrice).toBe(SATURDAY_ONLY_LIST_AED);
    expect(marsa.days[0]?.unitPrice).toBe(SATURDAY_ONLY_LIST_AED);
  });

  it("does not invent a from-price when every day is contact-only", () => {
    const overlay = overlayForSlug(
      [
        {
          ...skybridgeFriday,
          slug: "paddock-club",
          day: "3-day weekend",
          buyable: false,
          unitPrice: 0,
          reason: "contact",
        },
      ],
      "paddock-club",
    );
    expect(overlay.fromPrice).toBeNull();
    expect(overlay.anyBuyable).toBe(false);
  });
});
