import { describe, expect, it } from "vitest";

import { overlayForSlug } from "@/lib/crm-catalog";
import type { CrmCatalogItem } from "@/lib/crm-client";
import {
  presentmentPaidAed,
  SATURDAY_ONLY_LIST_AED,
  SATURDAY_ONLY_LIST_USD,
  usdToAed,
} from "@/lib/money";
import {
  applyPromoCode,
  F1JEM10_CODE,
  F1JEM10_PERCENT,
  F1JEM10_SLUGS,
  landingPromoFor,
  normalizePromoCode,
  presentmentPromoLabel,
  promoCodeFromSearch,
  promoErrorIfInvalid,
  quoteLandingOffer,
  roundMoney,
} from "@/lib/promo";
import { PACKAGES } from "@/lib/packages";
import { packagePromoUrl } from "@/lib/site";

describe("promo codes", () => {
  it("normalises codes so F1JEM10 and f1jem10 are the same", () => {
    expect(normalizePromoCode("  f1jem10 ")).toBe("F1JEM10");
  });

  it("does not recognise retired Friday-only codes", () => {
    for (const code of ["MBDXBFRI", "BMDFRI", "BMFRI", "ZKADFRI"] as const) {
      expect(
        applyPromoCode({
          code,
          slug: "skybridge-terrace",
          day: "Friday",
          unitPrice: 495,
          currency: "USD",
        }),
      ).toMatchObject({ ok: false, message: "That code isn't recognised." });
      expect(
        applyPromoCode({
          code,
          slug: "marsa-box",
          day: "Friday",
          unitPrice: 450,
          currency: "USD",
        }),
      ).toMatchObject({ ok: false, message: "That code isn't recognised." });
      expect(landingPromoFor(code, "skybridge-terrace")).toBeNull();
      expect(landingPromoFor(code, "marsa-box")).toBeNull();
    }
  });

  it("keeps Saturday Skybridge and Marsa Box at AED 3,500", () => {
    const friday: CrmCatalogItem = {
      slug: "marsa-box",
      day: "Friday",
      packageId: "abudhabi-marsa-box-friday-2026",
      name: "Friday Marsa Box by ZK",
      currency: "USD",
      unitPrice: 450,
      sellable: 10,
      buyable: true,
      reason: null,
    };
    const saturdayCrmUsd = 1500;
    const items: CrmCatalogItem[] = [
      friday,
      {
        ...friday,
        day: "Saturday",
        packageId: "abudhabi-marsa-box-saturday-2026",
        name: "Saturday Marsa Box by ZK",
        unitPrice: saturdayCrmUsd,
      },
      {
        ...friday,
        slug: "skybridge-terrace",
        packageId: "abudhabi-skybridge-terrace-friday-2026",
        name: "Friday Skybridge Terrace",
        unitPrice: 495,
      },
      {
        ...friday,
        slug: "skybridge-terrace",
        day: "Saturday",
        packageId: "abudhabi-skybridge-terrace-saturday-2026",
        name: "Saturday Skybridge Terrace",
        unitPrice: saturdayCrmUsd,
      },
    ];

    const marsa = overlayForSlug(items, "marsa-box");
    const skybridge = overlayForSlug(items, "skybridge-terrace");
    expect(marsa.days.find((day) => day.day === "Saturday")?.unitPrice).toBe(
      SATURDAY_ONLY_LIST_USD,
    );
    expect(skybridge.days.find((day) => day.day === "Saturday")?.unitPrice).toBe(
      SATURDAY_ONLY_LIST_USD,
    );
    expect(usdToAed(SATURDAY_ONLY_LIST_USD)).toBe(SATURDAY_ONLY_LIST_AED);
    expect(saturdayCrmUsd).toBeGreaterThan(SATURDAY_ONLY_LIST_USD);
    expect(marsa.days.find((day) => day.day === "Friday")).toMatchObject({
      buyable: false,
      reason: "sold_out",
    });
    expect(skybridge.days.find((day) => day.day === "Friday")).toMatchObject({
      buyable: false,
      reason: "sold_out",
    });
    expect(marsa.days.find((day) => day.day === "Saturday")?.buyable).toBe(true);
    expect(skybridge.days.find((day) => day.day === "Saturday")).toMatchObject({
      buyable: false,
      reason: "sold_out",
    });
  });

  it("takes 15% off Saturday and Sunday Marsa Box with BM15", () => {
    expect(
      applyPromoCode({ code: "BM15", slug: "marsa-box", day: "Saturday", unitPrice: 800 }),
    ).toMatchObject({ ok: true, applied: true, code: "BM15", unitPrice: 680, percent: 15 });
    expect(
      applyPromoCode({ code: "bm15", slug: "marsa-box", day: "Sunday", unitPrice: 800 }),
    ).toMatchObject({ ok: true, applied: true, unitPrice: 680 });
  });

  it("takes 15% off Skybridge, Marsa Box and Velocity Terrace with MBDXB15", () => {
    expect(
      applyPromoCode({
        code: "MBDXB15",
        slug: "skybridge-terrace",
        day: "Sunday",
        unitPrice: 3500,
      }),
    ).toMatchObject({
      ok: true,
      applied: true,
      unitPrice: 2975,
    });
    expect(
      applyPromoCode({ code: "MBDXB15", slug: "marsa-box", day: "3-day weekend", unitPrice: 2000 }),
    ).toMatchObject({
      ok: true,
      applied: true,
      unitPrice: 1700,
    });
    expect(
      applyPromoCode({
        code: "MBDXB15",
        slug: "velocity-terrace",
        day: "Saturday",
        unitPrice: 495,
      }),
    ).toMatchObject({
      ok: true,
      applied: true,
      unitPrice: 420.75,
      percent: 15,
    });
  });

  it("does not stack percent codes", () => {
    expect(
      applyPromoCode({
        code: "F1JEM10 MBDXB15",
        slug: "skybridge-terrace",
        day: "Saturday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    expect(
      applyPromoCode({
        code: "MBDXB15+BM15",
        slug: "marsa-box",
        day: "Saturday",
        unitPrice: 800,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    const ten = applyPromoCode({
      code: "F1JEM10",
      slug: "skybridge-terrace",
      day: "Saturday",
      unitPrice: 495,
    });
    const fifteen = applyPromoCode({
      code: "MBDXB15",
      slug: "skybridge-terrace",
      day: "Saturday",
      unitPrice: 495,
    });
    expect(ten.ok && ten.applied && ten.unitPrice).toBe(445.5);
    expect(fifteen.ok && fifteen.applied && fifteen.unitPrice).toBe(420.75);
    expect(promoErrorIfInvalid("MBDXB15", "skybridge-terrace", "Saturday")).toBeNull();
  });

  it("rejects BM15 except on Saturday and Sunday Marsa Box", () => {
    expect(
      applyPromoCode({ code: "BM15", slug: "marsa-box", day: "Friday", unitPrice: 450 }),
    ).toMatchObject({
      ok: false,
      message: "BM15 is only valid on Saturday and Sunday Marsa Box.",
    });
    expect(
      applyPromoCode({ code: "BM15", slug: "marsa-box", day: "3-day weekend", unitPrice: 2000 }),
    ).toMatchObject({
      ok: false,
      message: "BM15 is only valid on Saturday and Sunday Marsa Box.",
    });
    expect(
      applyPromoCode({ code: "BM15", slug: "skybridge-terrace", day: "Saturday", unitPrice: 495 }),
    ).toMatchObject({
      ok: false,
      message: "BM15 is only valid on Saturday and Sunday Marsa Box.",
    });
  });

  it("rejects MBDXB15 on packages outside the three lounges", () => {
    expect(
      applyPromoCode({
        code: "MBDXB15",
        slug: "west-grandstand",
        day: "3-day weekend",
        unitPrice: 900,
      }),
    ).toMatchObject({
      ok: false,
      message: "MBDXB15 is valid on Skybridge Terrace, Marsa Box and Velocity Terrace.",
    });
  });

  it("takes 10% off every buyable package with F1JEM10 and never stacks", () => {
    expect(normalizePromoCode("  f1jem10 ")).toBe(F1JEM10_CODE);
    expect(F1JEM10_PERCENT).toBe(10);
    expect(F1JEM10_SLUGS).toEqual(
      PACKAGES.filter((pkg) => pkg.slug !== "paddock-club").map((pkg) => pkg.slug),
    );
    expect(F1JEM10_SLUGS).not.toContain("paddock-club");
    expect(F1JEM10_SLUGS).toEqual(
      expect.arrayContaining([
        "skybridge-terrace",
        "marsa-box",
        "velocity-terrace",
        "club-58",
        "marina-views-brunch",
        "south-club",
        "south-grandstand",
        "north-grandstand",
        "west-grandstand",
      ]),
    );

    for (const slug of F1JEM10_SLUGS) {
      const result = applyPromoCode({
        code: "f1jem10",
        slug,
        day: "3-day weekend",
        unitPrice: 2000,
        currency: "USD",
      });
      expect(result).toMatchObject({
        ok: true,
        applied: true,
        code: F1JEM10_CODE,
        unitPrice: 1800,
        savings: 200,
        percent: 10,
        label: "10% off",
      });
    }

    expect(
      applyPromoCode({
        code: "F1JEM10",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: true, applied: true, code: "F1JEM10", unitPrice: 445.5, percent: 10 });
    expect(
      applyPromoCode({
        code: "F1JEM10",
        slug: "skybridge-terrace",
        day: "Saturday",
        unitPrice: SATURDAY_ONLY_LIST_USD,
      }),
    ).toMatchObject({
      ok: true,
      applied: true,
      unitPrice: roundMoney(SATURDAY_ONLY_LIST_USD * 0.9),
      percent: 10,
    });
    expect(
      applyPromoCode({
        code: "F1JEM10",
        slug: "club-58",
        day: "3-day weekend",
        unitPrice: 2498,
      }),
    ).toMatchObject({ ok: true, applied: true, unitPrice: 2248.2, percent: 10 });
    expect(presentmentPaidAed(2498, 2248.2, 10)).toBe(8257.5);
    expect(
      presentmentPaidAed(SATURDAY_ONLY_LIST_USD, roundMoney(SATURDAY_ONLY_LIST_USD * 0.9), 10),
    ).toBe(3150);
    expect(usdToAed(SATURDAY_ONLY_LIST_USD)).toBe(SATURDAY_ONLY_LIST_AED);

    expect(
      applyPromoCode({
        code: "F1JEM10",
        slug: "paddock-club",
        day: "3-day weekend",
        unitPrice: 9750,
      }),
    ).toMatchObject({
      ok: false,
      message: "F1JEM10 is valid on all packages except Paddock Club.",
    });
    expect(promoErrorIfInvalid("F1JEM10", "paddock-club", "3-day weekend")).toBe(
      "F1JEM10 is valid on all packages except Paddock Club.",
    );
    expect(promoErrorIfInvalid("F1JEM10", "west-grandstand", "3-day weekend")).toBeNull();
    expect(landingPromoFor("f1jem10", "marina-views-brunch")).toEqual({
      code: "F1JEM10",
      day: null,
    });
    expect(landingPromoFor("F1JEM10", "paddock-club")).toBeNull();

    expect(
      applyPromoCode({
        code: "F1JEM10 MBDXB15",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    expect(
      applyPromoCode({
        code: "F1JEM10+MBDXB15",
        slug: "skybridge-terrace",
        day: "Saturday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    expect(
      applyPromoCode({
        code: "F1JEM10,BM15",
        slug: "marsa-box",
        day: "Saturday",
        unitPrice: 800,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    const ten = applyPromoCode({
      code: "F1JEM10",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
    });
    const fifteen = applyPromoCode({
      code: "MBDXB15",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
    });
    expect(ten.ok && ten.applied && ten.unitPrice).toBe(445.5);
    expect(fifteen.ok && fifteen.applied && fifteen.unitPrice).toBe(420.75);
  });

  it("leaves the price unchanged when no code is entered", () => {
    expect(
      applyPromoCode({ code: " ", slug: "skybridge-terrace", day: "Friday", unitPrice: 495 }),
    ).toMatchObject({
      ok: true,
      applied: false,
      unitPrice: 495,
    });
  });

  it("presents dollar amounts in promo labels as AED without changing USD math", () => {
    expect(presentmentPromoLabel("10% off")).toBe("10% off");
    expect(presentmentPromoLabel("Offer at $175")).toContain("650");
    expect(usdToAed(175)).toBe(650);
    expect(presentmentPaidAed(495, 420.75, 15)).toBe(1551.25);
  });

  it("rejects unknown codes instead of silently ignoring them", () => {
    expect(
      applyPromoCode({ code: "FREESEATS", slug: "marsa-box", day: "Friday", unitPrice: 450 }),
    ).toMatchObject({
      ok: false,
      message: "That code isn't recognised.",
    });
  });

  it("reads promo from a search object or query string without dropping other params", () => {
    expect(promoCodeFromSearch({ promo: "f1jem10", fbclid: "abc" })).toBe("f1jem10");
    expect(promoCodeFromSearch("?promo=MBDXB15&fbclid=abc&utm_source=facebook")).toBe("MBDXB15");
    expect(promoCodeFromSearch({ fbclid: "abc" })).toBeUndefined();
  });

  it("does not lock remaining percent codes to a single day", () => {
    expect(landingPromoFor("MBDXB15", "skybridge-terrace")).toEqual({ code: "MBDXB15", day: null });
    expect(landingPromoFor("F1JEM10", "skybridge-terrace")).toEqual({ code: "F1JEM10", day: null });
    expect(landingPromoFor("BM15", "marsa-box")).toEqual({ code: "BM15", day: null });
    expect(landingPromoFor("MBDXB15", "club-58")).toBeNull();
    expect(
      quoteLandingOffer({
        code: "F1JEM10",
        slug: "skybridge-terrace",
        days: [
          {
            day: "3-day weekend",
            buyable: true,
            unitPrice: 2995,
            sourceUnitPrice: 2995,
            sourceCurrency: "USD",
            sellable: 12,
          },
        ],
      }),
    ).toBeNull();
  });

  it("builds shareable promo URLs for remaining codes", () => {
    expect(packagePromoUrl("skybridge-terrace", "MBDXB15")).toBe(
      "https://abudhabi.zk-sports.com/packages/skybridge-terrace?promo=MBDXB15",
    );
    expect(packagePromoUrl("marsa-box", "bm15")).toBe(
      "https://abudhabi.zk-sports.com/packages/marsa-box?promo=BM15",
    );
    expect(packagePromoUrl("club-58", "f1jem10")).toBe(
      "https://abudhabi.zk-sports.com/packages/club-58?promo=F1JEM10",
    );
  });
});
