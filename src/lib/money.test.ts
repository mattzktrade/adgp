import { describe, expect, it } from "vitest";

import {
  overlayForSlug,
  availabilityLabel,
  formatMoney,
  formatPresentment,
  formatPresentmentPaid,
  isWebsiteSoldOut,
  presentmentOverlay,
  publicPriceCaption,
  WEBSITE_SOLD_OUT,
} from "@/lib/crm-catalog";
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
  websiteListUsd,
  WEBSITE_LIST_PRICES,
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
    const velocityFriday: CrmCatalogItem = {
      ...skybridgeFriday,
      slug: "velocity-terrace",
      packageId: "abudhabi-2026-friday-velocity-terrace",
      name: "Friday Velocity Terrace",
    };
    const overlay = overlayForSlug(
      [
        velocityFriday,
        { ...velocityFriday, day: "3-day weekend", unitPrice: 2250, packageId: "weekend" },
        { ...velocityFriday, day: "Sunday", unitPrice: 1500, packageId: "sun" },
      ],
      "velocity-terrace",
    );
    expect(overlay.fromPrice).toBe(2250);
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
          { ...skybridgeFriday, day: "3-day weekend", unitPrice: 3000, packageId: "weekend" },
        ],
        "skybridge-terrace",
      ),
    );
    expect(overlay.currency).toBe("AED");
    expect(overlay.fromPrice).toBeNull();
    expect(overlay.days.find((day) => day.day === "3-day weekend")?.unitPrice).toBe(11000);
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

  it("sets Skybridge 3-day, Skybridge Sunday, Club 58 and Marina Views to the public AED list", () => {
    for (const row of WEBSITE_LIST_PRICES) {
      expect(websiteListUsd(row.slug, row.day)).toBe(row.usd);
      expect(usdToAed(row.usd)).toBe(row.aed);
      expect(stripeAedUnitAmount(row.usd)).toBe(row.aed * 100);
    }
    expect(websiteListUsd("skybridge-terrace", "Friday")).toBeUndefined();
    expect(websiteListUsd("velocity-terrace", "3-day weekend")).toBeUndefined();
    expect(websiteListUsd("marsa-box", "Sunday")).toBeUndefined();

    const skybridge = presentmentOverlay(
      overlayForSlug(
        [
          skybridgeFriday,
          {
            ...skybridgeFriday,
            day: "3-day weekend",
            packageId: "abudhabi-skybridge-terrace-3days-2026",
            name: "3 Day Skybridge Terrace",
            unitPrice: 3000,
          },
          {
            ...skybridgeFriday,
            day: "Sunday",
            packageId: "abudhabi-skybridge-terrace-sunday-2026",
            name: "Sunday Skybridge Terrace",
            unitPrice: 1995,
          },
          {
            ...skybridgeFriday,
            day: "Saturday",
            packageId: "abudhabi-skybridge-terrace-saturday-2026",
            name: "Saturday Skybridge Terrace",
            unitPrice: 950,
          },
        ],
        "skybridge-terrace",
      ),
    );
    expect(skybridge.fromPrice).toBeNull();
    expect(skybridge.anyBuyable).toBe(false);
    expect(skybridge.days.find((day) => day.day === "3-day weekend")).toMatchObject({
      sourceUnitPrice: 2995,
      unitPrice: 11000,
      buyable: false,
      reason: "sold_out",
    });
    expect(skybridge.days.find((day) => day.day === "Sunday")).toMatchObject({
      sourceUnitPrice: 1994,
      unitPrice: 7325,
    });
    expect(skybridge.days.find((day) => day.day === "Friday")?.unitPrice).toBe(usdToAed(495));
    expect(skybridge.days.find((day) => day.day === "Saturday")?.unitPrice).toBe(
      SATURDAY_ONLY_LIST_AED,
    );

    const club58 = presentmentOverlay(
      overlayForSlug(
        [
          {
            ...skybridgeFriday,
            slug: "club-58",
            day: "3-day weekend",
            packageId: "abudhabi-club-58-2026",
            name: "3 Day Club 58",
            unitPrice: 2500,
          },
        ],
        "club-58",
      ),
    );
    expect(club58.fromPrice).toBe(9175);
    expect(club58.days[0]).toMatchObject({ sourceUnitPrice: 2498, unitPrice: 9175 });

    const marina = presentmentOverlay(
      overlayForSlug(
        [
          {
            ...skybridgeFriday,
            slug: "marina-views-brunch",
            day: "3-day weekend",
            packageId: "abudhabi-marina-views-brunch-2026",
            name: "3 Day Marina Views Brunch",
            unitPrice: 1500,
          },
        ],
        "marina-views-brunch",
      ),
    );
    expect(marina.fromPrice).toBeNull();
    expect(marina.anyBuyable).toBe(false);
    expect(marina.days[0]).toMatchObject({
      sourceUnitPrice: 1497,
      unitPrice: 5500,
      buyable: false,
      reason: "sold_out",
    });

    const velocity = presentmentOverlay(
      overlayForSlug(
        [
          {
            ...skybridgeFriday,
            slug: "velocity-terrace",
            day: "3-day weekend",
            packageId: "abudhabi-2026-3-days-velocity-terrace",
            name: "3 Day Velocity Terrace",
            unitPrice: 2250,
          },
        ],
        "velocity-terrace",
      ),
    );
    expect(velocity.fromPrice).toBe(usdToAed(2250));
    expect(velocity.days[0]?.sourceUnitPrice).toBe(2250);
  });

  it("marks Skybridge, Marina Views, South Club and all grandstands sold out, plus Friday/Sunday/3-day Marsa", () => {
    expect(WEBSITE_SOLD_OUT).toEqual(
      expect.arrayContaining([
        { slug: "marsa-box", day: "3-day weekend" },
        { slug: "marsa-box", day: "Friday" },
        { slug: "marsa-box", day: "Sunday" },
        { slug: "skybridge-terrace", day: "3-day weekend" },
        { slug: "skybridge-terrace", day: "Friday" },
        { slug: "skybridge-terrace", day: "Saturday" },
        { slug: "skybridge-terrace", day: "Sunday" },
        { slug: "marina-views-brunch", day: "3-day weekend" },
        { slug: "south-club", day: "3-day weekend" },
        { slug: "south-grandstand", day: "3-day weekend" },
        { slug: "north-grandstand", day: "3-day weekend" },
        { slug: "west-grandstand", day: "3-day weekend" },
      ]),
    );
    expect(isWebsiteSoldOut("marsa-box", "Saturday")).toBe(false);
    expect(isWebsiteSoldOut("skybridge-terrace", "Friday")).toBe(true);
    expect(isWebsiteSoldOut("skybridge-terrace", "Sunday")).toBe(true);
    expect(isWebsiteSoldOut("skybridge-terrace", "Saturday")).toBe(true);
    expect(isWebsiteSoldOut("skybridge-terrace", "3-day weekend")).toBe(true);
    expect(isWebsiteSoldOut("marina-views-brunch", "3-day weekend")).toBe(true);
    expect(isWebsiteSoldOut("south-club", "3-day weekend")).toBe(true);
    expect(isWebsiteSoldOut("south-grandstand", "3-day weekend")).toBe(true);

    const marsaDays: CrmCatalogItem[] = [
      {
        ...skybridgeFriday,
        slug: "marsa-box",
        day: "3-day weekend",
        packageId: "abudhabi-marsa-box-3days-2026",
        name: "3 Day Marsa Box by ZK",
        unitPrice: 3500,
        sellable: 7,
      },
      {
        ...skybridgeFriday,
        slug: "marsa-box",
        day: "Friday",
        packageId: "abudhabi-marsa-box-friday-2026",
        name: "Friday Marsa Box by ZK",
        unitPrice: 395,
        sellable: 32,
      },
      {
        ...skybridgeFriday,
        slug: "marsa-box",
        day: "Saturday",
        packageId: "abudhabi-marsa-box-saturday-2026",
        name: "Saturday Marsa Box by ZK",
        unitPrice: 950,
        sellable: 113,
      },
      {
        ...skybridgeFriday,
        slug: "marsa-box",
        day: "Sunday",
        packageId: "abudhabi-marsa-box-sunday-2026",
        name: "Sunday Marsa Box by ZK",
        unitPrice: 2750,
        sellable: 7,
      },
    ];
    const marsa = overlayForSlug(marsaDays, "marsa-box");
    expect(marsa.anyBuyable).toBe(true);
    expect(marsa.fromPrice).toBe(SATURDAY_ONLY_LIST_USD);
    expect(marsa.days.find((day) => day.day === "3-day weekend")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(marsa.days.find((day) => day.day === "Friday")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(marsa.days.find((day) => day.day === "Sunday")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(marsa.days.find((day) => day.day === "Saturday")).toMatchObject({
      buyable: true,
      sellable: 113,
      sourceUnitPrice: SATURDAY_ONLY_LIST_USD,
    });
    expect(publicPriceCaption("marsa-box", presentmentOverlay(marsa))).toMatch(/3,500/);

    const skybridgeDays: CrmCatalogItem[] = [
      {
        ...skybridgeFriday,
        day: "3-day weekend",
        packageId: "abudhabi-skybridge-terrace-3days-2026",
        name: "3 Day Skybridge Terrace",
        unitPrice: 3000,
        sellable: 109,
      },
      { ...skybridgeFriday, sellable: 135 },
      {
        ...skybridgeFriday,
        day: "Saturday",
        packageId: "abudhabi-skybridge-terrace-saturday-2026",
        name: "Saturday Skybridge Terrace",
        unitPrice: 950,
        sellable: 194,
      },
      {
        ...skybridgeFriday,
        day: "Sunday",
        packageId: "abudhabi-skybridge-terrace-sunday-2026",
        name: "Sunday Skybridge Terrace",
        unitPrice: 1995,
        sellable: 109,
      },
    ];
    const skybridgeSold = overlayForSlug(skybridgeDays, "skybridge-terrace");
    expect(skybridgeSold.anyBuyable).toBe(false);
    expect(skybridgeSold.fromPrice).toBeNull();
    expect(skybridgeSold.days.find((day) => day.day === "Friday")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(skybridgeSold.days.find((day) => day.day === "Sunday")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(skybridgeSold.days.find((day) => day.day === "Saturday")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
      sourceUnitPrice: SATURDAY_ONLY_LIST_USD,
    });
    expect(skybridgeSold.days.find((day) => day.day === "3-day weekend")).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(publicPriceCaption("skybridge-terrace", presentmentOverlay(skybridgeSold))).toBe(
      "Sold out",
    );

    const marinaViews = overlayForSlug(
      [
        {
          ...skybridgeFriday,
          slug: "marina-views-brunch",
          day: "3-day weekend",
          packageId: "abudhabi-marina-views-brunch-2026",
          name: "3 Day Marina Views Brunch",
          unitPrice: 1500,
          sellable: 16,
        },
      ],
      "marina-views-brunch",
    );
    const southClub = overlayForSlug(
      [
        {
          ...skybridgeFriday,
          slug: "south-club",
          day: "3-day weekend",
          packageId: "abudhabi-south-club-2026",
          name: "3 Day South Club",
          unitPrice: 1200,
          sellable: 8,
        },
      ],
      "south-club",
    );
    const southGrandstand = overlayForSlug(
      [
        {
          ...skybridgeFriday,
          slug: "south-grandstand",
          day: "3-day weekend",
          packageId: "abudhabi-south-grandstand-2026",
          name: "3 Day South Grandstand Tickets",
          unitPrice: 400,
          sellable: 20,
        },
      ],
      "south-grandstand",
    );
    const north = overlayForSlug(
      [
        {
          ...skybridgeFriday,
          slug: "north-grandstand",
          day: "3-day weekend",
          packageId: "abudhabi-north-grandstand-2026",
          name: "3 Day North Grandstand Tickets",
          unitPrice: 500,
          sellable: 2,
        },
      ],
      "north-grandstand",
    );
    const west = overlayForSlug(
      [
        {
          ...skybridgeFriday,
          slug: "west-grandstand",
          day: "3-day weekend",
          packageId: "abudhabi-2026-west-grandstand",
          name: "3 Day West Grandstand Tickets",
          unitPrice: 500,
          sellable: 2,
        },
      ],
      "west-grandstand",
    );
    expect(marinaViews.anyBuyable).toBe(false);
    expect(southClub.anyBuyable).toBe(false);
    expect(southGrandstand.anyBuyable).toBe(false);
    expect(north.anyBuyable).toBe(false);
    expect(west.anyBuyable).toBe(false);
    expect(marinaViews.fromPrice).toBeNull();
    expect(southClub.fromPrice).toBeNull();
    expect(southGrandstand.fromPrice).toBeNull();
    expect(north.fromPrice).toBeNull();
    expect(west.fromPrice).toBeNull();
    expect(southClub.days[0]).toMatchObject({ buyable: false, sellable: 0, reason: "sold_out" });
    expect(southGrandstand.days[0]).toMatchObject({
      buyable: false,
      sellable: 0,
      reason: "sold_out",
    });
    expect(north.days[0]).toMatchObject({ buyable: false, sellable: 0, reason: "sold_out" });
    expect(west.days[0]).toMatchObject({ buyable: false, sellable: 0, reason: "sold_out" });
    expect(publicPriceCaption("marina-views-brunch", presentmentOverlay(marinaViews))).toBe(
      "Sold out",
    );
    expect(publicPriceCaption("south-club", presentmentOverlay(southClub))).toBe("Sold out");
    expect(publicPriceCaption("south-grandstand", presentmentOverlay(southGrandstand))).toBe(
      "Sold out",
    );
    expect(publicPriceCaption("north-grandstand", presentmentOverlay(north))).toBe("Sold out");
    expect(publicPriceCaption("west-grandstand", presentmentOverlay(west))).toBe("Sold out");
    expect(publicPriceCaption("paddock-club")).toBe("Contact");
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
