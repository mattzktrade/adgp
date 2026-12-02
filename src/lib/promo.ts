/** One discount code per booking. Codes are matched after trim + uppercase; they never combine. */

import { formatPresentment } from "@/lib/crm-catalog";
import { PACKAGES } from "@/lib/packages";

export const PERCENT_OFF_SLUGS = ["skybridge-terrace", "marsa-box", "velocity-terrace"] as const;
export const F1JEM10_CODE = "F1JEM10";
export const F1JEM10_PERCENT = 10;
/** Every package sold on this site except Paddock Club, which is contact-only. */
export const F1JEM10_SLUGS = PACKAGES.filter((pkg) => pkg.slug !== "paddock-club").map(
  (pkg) => pkg.slug,
);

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
  slugs: readonly string[];
  day: string;
  label: string;
  /** Package-specific copy when one code covers more than one lounge. */
  labels?: Readonly<Record<string, string>>;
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
    slugs: ["skybridge-terrace"],
    day: "Friday",
    label: "Friday Brunch Skybridge Terrace at $175",
    error: "MBDXBFRI is only valid on Friday Brunch Skybridge Terrace.",
  },
  BMDFRI: {
    kind: "fixed",
    code: "BMDFRI",
    amount: 175,
    slugs: ["marsa-box"],
    day: "Friday",
    label: "Friday Brunch Marsa Box at $175",
    error: "BMDFRI is only valid on Friday Brunch Marsa Box.",
  },
  BMFRI: {
    kind: "fixed",
    code: "BMFRI",
    amount: 175,
    slugs: ["marsa-box"],
    day: "Friday",
    label: "Friday Brunch Marsa Box at $175",
    error: "BMFRI is only valid on Friday Brunch Marsa Box.",
  },
  ZKADFRI: {
    kind: "fixed",
    code: "ZKADFRI",
    amount: 175,
    slugs: ["marsa-box", "skybridge-terrace"],
    day: "Friday",
    label: "Friday Brunch Marsa Box or Skybridge Terrace at $175",
    labels: {
      "marsa-box": "Friday Brunch Marsa Box at $175",
      "skybridge-terrace": "Friday Brunch Skybridge Terrace at $175",
    },
    error: "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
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
  F1JEM10: {
    kind: "percent",
    code: F1JEM10_CODE,
    percent: F1JEM10_PERCENT,
    slugs: F1JEM10_SLUGS,
    label: "10% off",
    error: "F1JEM10 is valid on all packages except Paddock Club.",
  },
};

export type LandingPromo = {
  code: string;
  /** Internal day key when the code is locked to one day; otherwise null. */
  day: string | null;
};

/** Read `?promo=` from a parsed search object or a raw query string. Leaves fbclid/UTM alone. */
export function promoCodeFromSearch(search: unknown): string | undefined {
  if (typeof search === "string") {
    const query = search.startsWith("?") ? search.slice(1) : search;
    const promo = new URLSearchParams(query).get("promo");
    return promo?.trim() ? promo.trim() : undefined;
  }
  if (!search || typeof search !== "object") return undefined;
  const promo = (search as Record<string, unknown>).promo;
  if (typeof promo !== "string") return undefined;
  const trimmed = promo.trim();
  return trimmed || undefined;
}

/** Resolve a URL/ad code for this package. Wrong-package codes return null. */
export function landingPromoFor(
  code: string | undefined | null,
  slug: string,
): LandingPromo | null {
  const key = normalizePromoCode(code);
  if (!key) return null;
  const promo = PROMOS[key];
  if (!promo) return null;
  if (promo.kind === "fixed") {
    if (!promo.slugs.includes(slug)) return null;
    return { code: promo.code, day: promo.day };
  }
  if (!promo.slugs.includes(slug)) return null;
  return { code: promo.code, day: promo.days?.length === 1 ? promo.days[0]! : null };
}

export function quoteLandingOffer(input: {
  code?: string | null;
  slug: string;
  days: Array<{
    day: string;
    buyable: boolean;
    unitPrice: number;
    sellable: number;
    sourceUnitPrice?: number;
    sourceCurrency?: string | null;
    currency?: string | null;
  }>;
}): {
  code: string;
  day: string;
  quote: PromoQuote;
  sellable: number;
  buyable: boolean;
  listCurrency: string;
} | null {
  const landing = landingPromoFor(input.code, input.slug);
  if (!landing?.day) return null;
  const selected = input.days.find((item) => item.day === landing.day);
  if (!selected?.buyable || !(selected.unitPrice > 0)) return null;
  const amount = selected.sourceUnitPrice ?? selected.unitPrice;
  const currency =
    (selected.sourceCurrency || selected.currency || "USD").trim().toUpperCase() || "USD";
  const result = applyPromoCode({
    code: landing.code,
    slug: input.slug,
    day: landing.day,
    unitPrice: amount,
    currency,
  });
  if (!result.ok || !result.applied) return null;
  return {
    code: landing.code,
    day: landing.day,
    quote: result,
    sellable: selected.sellable,
    buyable: selected.buyable,
    listCurrency: currency,
  };
}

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
  if (promo.kind === "fixed" && (!promo.slugs.includes(slug) || day !== promo.day))
    return promo.error;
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
  return label.replace(/\$([0-9]+(?:\.[0-9]+)?)/g, (_match, raw: string) =>
    formatPresentment(Number(raw), "USD"),
  );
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
    return quote(list, promo.amount, promo.code, promo.labels?.[input.slug] ?? promo.label);
  }

  const paid = roundMoney(list * (1 - promo.percent / 100));
  if (paid >= list) {
    return { ok: false, message: "This code does not reduce the price on this package." };
  }
  return quote(list, paid, promo.code, promo.label, promo.percent);
}
