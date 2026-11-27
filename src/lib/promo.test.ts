import { describe, expect, it } from "vitest";

import { presentmentPaidAed, usdToAed } from "@/lib/money";
import { applyPromoCode, normalizePromoCode, presentmentPromoLabel, promoErrorIfInvalid } from "@/lib/promo";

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
    expect(result).toMatchObject({ ok: true, applied: true, code: "BMDFRI", unitPrice: 175, savings: 275 });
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
      message: "MBDXBFRI is only valid on Friday Skybridge Terrace.",
    });
    expect(
      applyPromoCode({ code: "BMDFRI", slug: "velocity-terrace", day: "Friday", unitPrice: 495 }),
    ).toMatchObject({
      ok: false,
      message: "BMDFRI is only valid on Friday Marsa Box.",
    });
    expect(
      applyPromoCode({ code: "BMFRI", slug: "marsa-box", day: "Saturday", unitPrice: 800 }),
    ).toMatchObject({
      ok: false,
      message: "BMFRI is only valid on Friday Marsa Box.",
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
    expect(presentmentPromoLabel("Friday Skybridge Terrace at $175")).toContain("650");
    expect(presentmentPromoLabel("Friday Marsa Box at $175")).toContain("650");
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
});
