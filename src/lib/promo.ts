/** One discount code per booking. Codes are matched after trim + uppercase; they never combine. */

import { formatPresentment } from "@/lib/crm-catalog";

export const PERCENT_OFF_SLUGS = ["skybridge-terrace", "marsa-box", "velocity-terrace"] as const;

export type PromoQuote = {
  ok: true;
  applied: boolean;
  code: string | null;
  label: string | null;
  listUnitPrice: number;
  unitPrice: number;
  savings: number;
  percent: number | null;
};

export type PromoResult = PromoQuote | { ok: false; message: string };

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function normalizePromoCode(raw: string | undefined | null): string {
  return (raw ?? "").trim().toUpperCase();
}

type FixedPromo = {
  kind: "fixed";
  code: string;
  amount: number;
  slug: string;
  day: string;
  label: string;
  error: string;
};

type PercentPromo = {
  kind: "percent";
  code: string;
  percent: number;
  slugs: readonly string[];
  days?: readonly string[];
  label: string;
  error: string;
};

type PromoRule = FixedPromo | PercentPromo;

const PROMOS: Record<string, PromoRule> = {
  MBDXBFRI: {
    kind: "fixed",
    code: "MBDXBFRI",
    amount: 175,
    slug: "skybridge-terrace",
    day: "Friday",
    label: "Friday Skybridge Terrace at $175",
    error: "MBDXBFRI is only valid on Friday Skybridge Terrace.",
  },
  BMDFRI: {
    kind: "fixed",
    code: "BMDFRI",
    amount: 200,
    slug: "marsa-box",
    day: "Friday",
    label: "Friday Marsa Box at $200",
    error: "BMDFRI is only valid on Friday Marsa Box.",
  },
  BMFRI: {
    kind: "fixed",
    code: "BMFRI",
    amount: 175,
    slug: "marsa-box",
    day: "Friday",
    label: "Friday Marsa Box at $175",
    error: "BMFRI is only valid on Friday Marsa Box.",
  },
  MBDXB15: {
    kind: "percent",
    code: "MBDXB15",
    percent: 15,
    slugs: PERCENT_OFF_SLUGS,
    label: "15% off",
    error: "MBDXB15 is valid on Skybridge Terrace, Marsa Box and Velocity Terrace.",
  },
  BM15: {
    kind: "percent",
    code: "BM15",
    percent: 15,
    slugs: ["marsa-box"],
    days: ["Saturday", "Sunday"],
    label: "15% off Saturday and Sunday Marsa Box",
    error: "BM15 is only valid on Saturday and Sunday Marsa Box.",
  },
};

/** Reject unknown or wrong-package codes before a seat hold is created. */
export function promoErrorIfInvalid(
  code: string | undefined | null,
  slug: string,
  day: string,
): string | null {
  const key = normalizePromoCode(code);
  if (!key) return null;
  const promo = PROMOS[key];
  if (!promo) return "That code isn't recognised.";
  if (promo.kind === "fixed" && (slug !== promo.slug || day !== promo.day)) return promo.error;
  if (promo.kind === "percent") {
    if (!promo.slugs.includes(slug)) return promo.error;
    if (promo.days && !promo.days.includes(day)) return promo.error;
  }
  return null;
}

function quote(
  listUnitPrice: number,
  unitPrice: number,
  code: string,
  label: string,
  percent: number | null = null,
): PromoQuote {
  const paid = roundMoney(unitPrice);
  const list = roundMoney(listUnitPrice);
  return {
    ok: true,
    applied: true,
    code,
    label,
    listUnitPrice: list,
    unitPrice: paid,
    savings: roundMoney(list - paid),
    percent,
  };
}

function unchanged(listUnitPrice: number): PromoQuote {
  const list = roundMoney(listUnitPrice);
  return {
    ok: true,
    applied: false,
    code: null,
    label: null,
    listUnitPrice: list,
    unitPrice: list,
    savings: 0,
    percent: null,
  };
}

/** Customer-facing promo copy. Math stays USD; dollar amounts are shown in AED. */
export function presentmentPromoLabel(label: string | null): string | null {
  if (!label) return label;
  return label.replace(/\$([0-9]+(?:\.[0-9]+)?)/g, (_match, raw: string) => formatPresentment(Number(raw), "USD"));
}

/**
 * Apply at most one code to a catalog unit price.
 * Fixed-price offers are USD and never raise the price.
 */
export function applyPromoCode(input: {
  code?: string | null;
  slug: string;
  day: string;
  unitPrice: number;
  currency?: string | null;
}): PromoResult {
  const key = normalizePromoCode(input.code);
  if (!key) return unchanged(input.unitPrice);

  const mismatch = promoErrorIfInvalid(key, input.slug, input.day);
  if (mismatch) return { ok: false, message: mismatch };

  const promo = PROMOS[key]!;
  const list = input.unitPrice;
  if (!(list > 0) || !Number.isFinite(list)) {
    return { ok: false, message: "This code does not reduce the price on this package." };
  }

  if (promo.kind === "fixed") {
    const currency = (input.currency || "USD").trim().toUpperCase();
    if (currency && currency !== "USD") {
      return { ok: false, message: "This code is only valid on USD prices." };
    }
    if (list <= promo.amount) {
      return { ok: false, message: "This code does not reduce the price on this package." };
    }
    return quote(list, promo.amount, promo.code, promo.label);
  }

  const paid = roundMoney(list * (1 - promo.percent / 100));
  if (paid >= list) {
    return { ok: false, message: "This code does not reduce the price on this package." };
  }
  return quote(list, paid, promo.code, promo.label, promo.percent);
}
