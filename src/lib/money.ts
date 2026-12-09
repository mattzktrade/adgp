/**
 * Customer presentment on this site and Stripe. CRM packages, holds, and
 * orders stay in USD — this peg must match `AED_PER_USD` in the CRM.
 */
export const AED_PER_USD = 3.6725;
export const PRESENTMENT_CURRENCY = "AED";
export const AED_PRESENTMENT_STEP = 25;

/** Saturday-only Skybridge Terrace and Marsa Box public list. */
export const SATURDAY_ONLY_LIST_AED = 3500;
/**
 * USD catalog amount that presents as {@link SATURDAY_ONLY_LIST_AED}
 * after the peg and 25-dirham rounding (`953 * 3.6725` → AED 3,500).
 */
export const SATURDAY_ONLY_LIST_USD = 953;
export const SATURDAY_ONLY_PRICE_SLUGS = ["skybridge-terrace", "marsa-box"] as const;

/**
 * Public AED list for selected days, with the USD catalog amount that presents
 * as that figure after the peg and 25-dirham rounding. Checkout holds send the
 * USD amount so Stripe charges the same AED as the package pages.
 */
export const WEBSITE_LIST_PRICES = [
  {
    slug: "skybridge-terrace",
    day: "Saturday",
    aed: SATURDAY_ONLY_LIST_AED,
    usd: SATURDAY_ONLY_LIST_USD,
  },
  { slug: "marsa-box", day: "Saturday", aed: SATURDAY_ONLY_LIST_AED, usd: SATURDAY_ONLY_LIST_USD },
  { slug: "skybridge-terrace", day: "3-day weekend", aed: 11000, usd: 2995 },
  { slug: "skybridge-terrace", day: "Sunday", aed: 7325, usd: 1994 },
  { slug: "club-58", day: "3-day weekend", aed: 9175, usd: 2498 },
  { slug: "marina-views-brunch", day: "3-day weekend", aed: 5500, usd: 1497 },
] as const;

export function websiteListUsd(slug: string, day: string): number | undefined {
  return WEBSITE_LIST_PRICES.find((row) => row.slug === slug && row.day === day)?.usd;
}

export function isSaturdayOnlyWebsitePrice(slug: string, day: string): boolean {
  return day === "Saturday" && (SATURDAY_ONLY_PRICE_SLUGS as readonly string[]).includes(slug);
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/** Round AED up to a clean 25-dirham step. Exact multiples stay put. */
export function roundAedPresentment(amount: number): number {
  if (!(amount > 0)) return 0;
  return Math.ceil(amount / AED_PRESENTMENT_STEP) * AED_PRESENTMENT_STEP;
}

export function usdToAed(amount: number): number {
  return roundAedPresentment(amount * AED_PER_USD);
}

/**
 * Amount the guest pays in AED. Percent-off is taken from the rounded list
 * price on screen so 15% of AED 1,825 is 1,551.25 — not USD 15% converted.
 * Fixed USD promos still convert with the peg ($175 → AED 650).
 */
export function presentmentPaidAed(
  listUsd: number,
  paidUsd: number,
  percent?: number | null,
): number {
  if (percent && percent > 0 && listUsd > 0) {
    return roundMoney(usdToAed(listUsd) * (1 - percent / 100));
  }
  return usdToAed(paidUsd);
}

export function toPresentment(
  amount: number,
  currency?: string | null,
): { amount: number; currency: string } {
  const code = (currency || "USD").trim().toUpperCase() || "USD";
  if (code === PRESENTMENT_CURRENCY) {
    return { amount: roundAedPresentment(amount), currency: PRESENTMENT_CURRENCY };
  }
  if (code === "USD") {
    return { amount: usdToAed(amount), currency: PRESENTMENT_CURRENCY };
  }
  return { amount: roundMoney(amount), currency: code };
}

export function stripeAedUnitAmount(
  usdPaid: number,
  options?: { listUsd?: number; percent?: number | null },
): number {
  return Math.round(
    presentmentPaidAed(options?.listUsd ?? usdPaid, usdPaid, options?.percent) * 100,
  );
}
