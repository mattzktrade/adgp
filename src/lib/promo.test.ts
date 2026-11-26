import { describe, expect, it } from "vitest";

import { applyPromoCode, normalizePromoCode, promoErrorIfInvalid } from "@/lib/promo";

describe("promo codes", () => {
  it("normalises codes so DXBMBFRI and dxbmbfri are the same", () => {
    expect(normalizePromoCode("  dxbmbfri ")).toBe("DXBMBFRI");
  });

  it("sets Friday Skybridge Terrace to $200 with DXBMBFRI", () => {
    const result = applyPromoCode({
      code: "dxbmbfri",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
      currency: "USD",
    });
    expect(result).toMatchObject({
      ok: true,
      applied: true,
      code: "DXBMBFRI",
      unitPrice: 200,
      savings: 295,
    });
  });

  it("sets Friday Marsa Box to $200 with BMDFRI", () => {
    const result = applyPromoCode({
      code: "BMDFRI",
      slug: "marsa-box",
      day: "Friday",
      unitPrice: 450,
      currency: "USD",
    });
    expect(result).toMatchObject({ ok: true, applied: true, code: "BMDFRI", unitPrice: 200 });
  });

  it("takes 15% off Skybridge, Marsa Box and Velocity Terrace with DXBMB15", () => {
    expect(
      applyPromoCode({
        code: "DXBMB15",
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
      applyPromoCode({ code: "DXBMB15", slug: "marsa-box", day: "3-day weekend", unitPrice: 2000 }),
    ).toMatchObject({
      ok: true,
      applied: true,
      unitPrice: 1700,
    });
    expect(
      applyPromoCode({
        code: "DXBMB15",
        slug: "velocity-terrace",
        day: "Saturday",
        unitPrice: 495,
      }),
    ).toMatchObject({
      ok: true,
      applied: true,
      unitPrice: 420.75,
    });
  });

  it("does not stack a Friday $200 code with 15% off", () => {
    expect(
      applyPromoCode({
        code: "DXBMBFRI DXBMB15",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false });
    expect(
      applyPromoCode({
        code: "DXBMBFRI+DXBMB15",
        slug: "skybridge-terrace",
        day: "Friday",
        unitPrice: 495,
      }),
    ).toMatchObject({ ok: false });
    const friday = applyPromoCode({
      code: "DXBMBFRI",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
    });
    const fifteen = applyPromoCode({
      code: "DXBMB15",
      slug: "skybridge-terrace",
      day: "Friday",
      unitPrice: 495,
    });
    expect(friday.ok && friday.applied && friday.unitPrice).toBe(200);
    expect(fifteen.ok && fifteen.applied && fifteen.unitPrice).toBe(420.75);
    expect(promoErrorIfInvalid("DXBMB15", "skybridge-terrace", "Friday")).toBeNull();
  });

  it("rejects Friday-only codes on the wrong day or package", () => {
    expect(
      applyPromoCode({
        code: "DXBMBFRI",
        slug: "skybridge-terrace",
        day: "Saturday",
        unitPrice: 495,
      }),
    ).toMatchObject({
      ok: false,
      message: "DXBMBFRI is only valid on Friday Skybridge Terrace.",
    });
    expect(
      applyPromoCode({ code: "BMDFRI", slug: "velocity-terrace", day: "Friday", unitPrice: 495 }),
    ).toMatchObject({
      ok: false,
      message: "BMDFRI is only valid on Friday Marsa Box.",
    });
  });

  it("rejects DXBMB15 on packages outside the three lounges", () => {
    expect(
      applyPromoCode({
        code: "DXBMB15",
        slug: "west-grandstand",
        day: "3-day weekend",
        unitPrice: 900,
      }),
    ).toMatchObject({
      ok: false,
      message: "DXBMB15 is valid on Skybridge Terrace, Marsa Box and Velocity Terrace.",
    });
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

  it("rejects unknown codes instead of silently ignoring them", () => {
    expect(
      applyPromoCode({ code: "FREESEATS", slug: "marsa-box", day: "Friday", unitPrice: 450 }),
    ).toMatchObject({
      ok: false,
      message: "That code isn't recognised.",
    });
  });
});
