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
  it("normalises codes so MBDXBFRI and mbdxbfri are the same", () => {
    expect(normalizePromoCode("  mbdxbfri ")).toBe("MBDXBFRI");
  });

  it("sets Friday Skybridge Terrace to $175 with MBDXBFRI", () => {
    const result = applyPromoCode({
      code: "mbdxbfri",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
      currency: "USD",
    });
    expect(result).toMatchObject({
      ok: true,
      applied: true,
      code: "MBDXBFRI",
      unitPrice: 175,
      savings: 320,
    });
  });

  it("sets Friday Marsa Box to $175 with BMDFRI", () => {
    const result = applyPromoCode({
      code: "BMDFRI",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: 450,
      currency: "USD",
    });
    expect(result).toMatchObject({
      ok: true,
      applied: true,
      code: "BMDFRI",
      unitPrice: 175,
      savings: 275,
    });
  });

  it("sets Friday Marsa Box to $175 with BMFRI", () => {
    const result = applyPromoCode({
      code: "bmfri",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: 450,
      currency: "USD",
    });
    expect(result).toMatchObject({
      ok: true,
      applied: true,
      code: "BMFRI",
      unitPrice: 175,
      savings: 275,
    });
  });

  it("sets Friday Marsa Box or Friday Skybridge Terrace to $175 / AED 650 with ZKADFRI", () => {
    const marsa = applyPromoCode({
      code: "zkadfri",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: 450,
      currency: "USD",
    });
    const skybridge = applyPromoCode({
      code: "ZKADFRI",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
      currency: "USD",
    });
    expect(marsa).toMatchObject({
      ok: true,
      applied: true,
      code: "ZKADFRI",
      unitPrice: 175,
      savings: 275,
      percent: null,
      label: "Friday Brunch Marsa Box at $175",
    });
    expect(skybridge).toMatchObject({
      ok: true,
      applied: true,
      code: "ZKADFRI",
      unitPrice: 175,
      savings: 320,
      percent: null,
      label: "Friday Brunch Skybridge Terrace at $175",
    });
    expect(usdToAed(175)).toBe(650);
    expect(presentmentPaidAed(450, 175)).toBe(650);
    expect(presentmentPaidAed(495, 175)).toBe(650);
  });

  it("keeps Saturday Skybridge and Marsa Box at AED 3,500 while ZKADFRI still prices Friday at AED 650", () => {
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

    const zkadfriMarsa = applyPromoCode({
      code: "ZKADFRI",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: marsa.days.find((day) => day.day === "Friday")!.unitPrice,
      currency: "USD",
    });
    const zkadfriSkybridge = applyPromoCode({
      code: "ZKADFRI",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: skybridge.days.find((day) => day.day === "Friday")!.unitPrice,
      currency: "USD",
    });
    expect(zkadfriMarsa).toMatchObject({
      ok: true,
      applied: true,
      code: "ZKADFRI",
      unitPrice: 175,
    });
    expect(zkadfriSkybridge).toMatchObject({
      ok: true,
      applied: true,
      code: "ZKADFRI",
      unitPrice: 175,
    });
    expect(
      applyPromoCode({
        code: "ZKADFRI",
        slug: "marsa-box",
        day: "Saturday",
        unitPrice: SATURDAY_ONLY_LIST_USD,
        currency: "USD",
      }),
    ).toMatchObject({
      ok: false,
      message:
        "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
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

  it("does not stack a Friday fixed code with 15% off", () => {
    expect(
      applyPromoCode({
        code: "MBDXBFRI MBDXB15",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false });
    expect(
      applyPromoCode({
        code: "MBDXBFRI+MBDXB15",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false });
    const friday = applyPromoCode({
      code: "MBDXBFRI",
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
    expect(friday.ok && friday.applied && friday.unitPrice).toBe(175);
    expect(fifteen.ok && fifteen.applied && fifteen.unitPrice).toBe(420.75);
    expect(promoErrorIfInvalid("MBDXB15", "skybridge-terrace", "Friday")).toBeNull();
  });

  it("does not stack ZKADFRI with another code", () => {
    expect(
      applyPromoCode({
        code: "ZKADFRI BM15",
        slug: "marsa-box",
        day: "Friday",
        unitPrice: 450,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    expect(
      applyPromoCode({
        code: "ZKADFRI+MBDXB15",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    expect(
      applyPromoCode({
        code: "ZKADFRI,BMFRI",
        slug: "marsa-box",
        day: "Friday",
        unitPrice: 450,
      }),
    ).toMatchObject({ ok: false, message: "That code isn't recognised." });
    const zkadfri = applyPromoCode({
      code: "ZKADFRI",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: 450,
    });
    const fifteen = applyPromoCode({
      code: "MBDXB15",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: 450,
    });
    expect(zkadfri.ok && zkadfri.applied && zkadfri.unitPrice).toBe(175);
    expect(fifteen.ok && fifteen.applied && fifteen.unitPrice).toBe(382.5);
  });

  it("rejects Friday-only codes on the wrong day or package", () => {
    expect(
      applyPromoCode({
        code: "MBDXBFRI",
        slug: "skybridge-terrace",
        day: "Saturday",
        unitPrice: 495,
      }),
    ).toMatchObject({
      ok: false,
      message: "MBDXBFRI is only valid on Friday Brunch Skybridge Terrace.",
    });
    expect(
      applyPromoCode({ code: "BMDFRI", slug: "velocity-terrace", day: "Friday", unitPrice: 495 }),
    ).toMatchObject({
      ok: false,
      message: "BMDFRI is only valid on Friday Brunch Marsa Box.",
    });
    expect(
      applyPromoCode({ code: "BMFRI", slug: "marsa-box", day: "Saturday", unitPrice: 800 }),
    ).toMatchObject({
      ok: false,
      message: "BMFRI is only valid on Friday Brunch Marsa Box.",
    });
    expect(
      applyPromoCode({
        code: "ZKADFRI",
        slug: "velocity-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({
      ok: false,
      message:
        "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
    });
    expect(
      applyPromoCode({ code: "ZKADFRI", slug: "marsa-box", day: "Saturday", unitPrice: 800 }),
    ).toMatchObject({
      ok: false,
      message:
        "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
    });
    expect(
      applyPromoCode({
        code: "ZKADFRI",
        slug: "skybridge-terrace",
        day: "3-day weekend",
        unitPrice: 5500,
      }),
    ).toMatchObject({
      ok: false,
      message:
        "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
    });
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
        code: "F1JEM10+ZKADFRI",
        slug: "skybridge-terrace",
        day: "Friday",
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
    const fridayFixed = applyPromoCode({
      code: "MBDXBFRI",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
    });
    expect(ten.ok && ten.applied && ten.unitPrice).toBe(445.5);
    expect(fifteen.ok && fifteen.applied && fifteen.unitPrice).toBe(420.75);
    expect(fridayFixed.ok && fridayFixed.applied && fridayFixed.unitPrice).toBe(175);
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

  it("presents fixed-code labels in AED without changing USD math", () => {
    expect(presentmentPromoLabel("Friday Brunch Skybridge Terrace at $175")).toContain("650");
    expect(presentmentPromoLabel("Friday Brunch Marsa Box at $175")).toContain("650");
    expect(usdToAed(175)).toBe(650);
    const friday = applyPromoCode({
      code: "MBDXBFRI",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
      currency: "USD",
    });
    expect(friday.ok && friday.applied && friday.unitPrice).toBe(175);
    expect(friday.ok && friday.applied && friday.percent).toBeNull();
    expect(presentmentPaidAed(495, 175)).toBe(650);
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
    expect(promoCodeFromSearch({ promo: "mbdxbfri", fbclid: "abc" })).toBe("mbdxbfri");
    expect(promoCodeFromSearch("?promo=BMFRI&fbclid=abc&utm_source=facebook")).toBe("BMFRI");
    expect(promoCodeFromSearch({ fbclid: "abc" })).toBeUndefined();
  });

  it("locks Friday ad codes to the matching package day", () => {
    expect(landingPromoFor("MBDXBFRI", "skybridge-terrace")).toEqual({
      code: "MBDXBFRI",
      day: "Friday",
    });
    expect(landingPromoFor("bmfri", "marsa-box")).toEqual({ code: "BMFRI", day: "Friday" });
    expect(landingPromoFor("BMFRI", "skybridge-terrace")).toBeNull();
    expect(landingPromoFor("MBDXB15", "skybridge-terrace")).toEqual({ code: "MBDXB15", day: null });
    expect(landingPromoFor("ZKADFRI", "marsa-box")).toEqual({ code: "ZKADFRI", day: "Friday" });
    expect(landingPromoFor("zkadfri", "skybridge-terrace")).toEqual({
      code: "ZKADFRI",
      day: "Friday",
    });
    expect(landingPromoFor("ZKADFRI", "velocity-terrace")).toBeNull();
  });

  it("quotes Friday landing offers at $175 / AED 650", () => {
    const skybridge = quoteLandingOffer({
      code: "MBDXBFRI",
      slug: "skybridge-terrace",
      days: [
        {
          day: "Friday",
          buyable: true,
          unitPrice: 495,
          sourceUnitPrice: 495,
          sourceCurrency: "USD",
          sellable: 12,
        },
      ],
    });
    expect(skybridge).toMatchObject({
      code: "MBDXBFRI",
      day: "Friday",
      quote: { applied: true, unitPrice: 175 },
    });
    expect(
      quoteLandingOffer({
        code: "BMFRI",
        slug: "marsa-box",
        days: [{ day: "Friday", buyable: false, unitPrice: 450, sellable: 0 }],
      }),
    ).toBeNull();
    const zkadfriSkybridge = quoteLandingOffer({
      code: "ZKADFRI",
      slug: "skybridge-terrace",
      days: [
        {
          day: "Friday",
          buyable: true,
          unitPrice: 495,
          sourceUnitPrice: 495,
          sourceCurrency: "USD",
          sellable: 12,
        },
      ],
    });
    expect(zkadfriSkybridge).toMatchObject({
      code: "ZKADFRI",
      day: "Friday",
      quote: { applied: true, unitPrice: 175, label: "Friday Brunch Skybridge Terrace at $175" },
    });
    expect(
      quoteLandingOffer({
        code: "ZKADFRI",
        slug: "marsa-box",
        days: [
          {
            day: "Friday",
            buyable: true,
            unitPrice: 450,
            sourceUnitPrice: 450,
            sourceCurrency: "USD",
            sellable: 10,
          },
        ],
      }),
    ).toMatchObject({
      code: "ZKADFRI",
      day: "Friday",
      quote: { applied: true, unitPrice: 175, label: "Friday Brunch Marsa Box at $175" },
    });
  });

  it("builds shareable Friday ad URLs", () => {
    expect(packagePromoUrl("skybridge-terrace", "MBDXBFRI")).toBe(
      "https://abudhabi.zk-sports.com/packages/skybridge-terrace?promo=MBDXBFRI",
    );
    expect(packagePromoUrl("marsa-box", "bmfri")).toBe(
      "https://abudhabi.zk-sports.com/packages/marsa-box?promo=BMFRI",
    );
    expect(packagePromoUrl("marsa-box", "ZKADFRI")).toBe(
      "https://abudhabi.zk-sports.com/packages/marsa-box?promo=ZKADFRI",
    );
    expect(packagePromoUrl("skybridge-terrace", "zkadfri")).toBe(
      "https://abudhabi.zk-sports.com/packages/skybridge-terrace?promo=ZKADFRI",
    );
    expect(packagePromoUrl("club-58", "f1jem10")).toBe(
      "https://abudhabi.zk-sports.com/packages/club-58?promo=F1JEM10",
    );
  });
});
