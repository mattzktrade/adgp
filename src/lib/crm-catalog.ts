import { crmAdgpFetch, isCrmCatalogConfigured, type CrmCatalogItem } from "@/lib/crm-client";
import {
  PRESENTMENT_CURRENCY,
  presentmentPaidAed,
  roundMoney,
  toPresentment,
  websiteListUsd,
} from "@/lib/money";
import { dayOptionsFor } from "@/lib/packages";

export type DayAvailability = {
  day: string;
  packageId: string;
  name: string;
  currency: string;
  unitPrice: number;
  sourceUnitPrice: number;
  sourceCurrency: string;
  sellable: number;
  buyable: boolean;
  reason: string | null;
};

export type PackageOverlay = {
  slug: string;
  days: DayAvailability[];
  fromPrice: number | null;
  currency: string;
  anyBuyable: boolean;
};

/**
 * Days this site must treat as sold out even if CRM still has stock.
 * Saturday Marsa Box stays on sale.
 */
export const WEBSITE_SOLD_OUT = [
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
] as const;

export const WEBSITE_SOLD_OUT_MESSAGE =
  "This allocation is gone. Message us if you want a waitlist or another day.";

export function isWebsiteSoldOut(slug: string, day: string): boolean {
  return WEBSITE_SOLD_OUT.some((row) => row.slug === slug && row.day === day);
}

const CACHE_MS = 30_000;
const FETCH_MS = 8_000;
let catalogCache: { at: number; items: CrmCatalogItem[] } | null = null;

export function availabilityLabel(sellable: number, buyable: boolean): string {
  if (!buyable && sellable <= 0) return "Sold out";
  if (!buyable) return "Contact us";
  if (sellable <= 10) return `Only ${sellable} left`;
  return "Available";
}

/** Listing/compare caption: live from-price, Contact for Paddock Club, Sold out when nothing is buyable. */
export function publicPriceCaption(slug: string, overlay?: PackageOverlay | null): string | null {
  if (overlay?.fromPrice) return formatMoney(overlay.fromPrice, overlay.currency);
  if (slug === "paddock-club") return "Contact";
  if (overlay && overlay.days.length > 0 && !overlay.anyBuyable) return "Sold out";
  return null;
}

export function formatMoney(amount: number, currency = PRESENTMENT_CURRENCY): string {
  const cents = Math.round(amount * 100);
  const fractionDigits = cents % 100 === 0 ? 0 : 2;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(cents / 100);
  } catch {
    return fractionDigits === 0
      ? `${currency} ${Math.round(amount)}`
      : `${currency} ${(cents / 100).toFixed(2)}`;
  }
}

export function formatPresentment(amount: number, currency?: string | null): string {
  const presented = toPresentment(amount, currency);
  return formatMoney(presented.amount, presented.currency);
}

/** Paid AED after a percent-off of the shown list price, or a converted fixed USD promo. */
export function formatPresentmentPaid(
  listUsd: number,
  paidUsd: number,
  percent?: number | null,
  guests = 1,
): string {
  const each = presentmentPaidAed(listUsd, paidUsd, percent);
  return formatMoney(roundMoney(each * Math.max(1, guests)), PRESENTMENT_CURRENCY);
}

/** Convert a USD CRM overlay into AED for public pages. Leaves source prices in USD for promo + Stripe. */
export function presentmentOverlay(overlay: PackageOverlay): PackageOverlay {
  const overlayCurrency = toPresentment(overlay.fromPrice ?? 0, overlay.currency).currency;
  return {
    ...overlay,
    fromPrice:
      overlay.fromPrice != null ? toPresentment(overlay.fromPrice, overlay.currency).amount : null,
    currency: overlayCurrency || PRESENTMENT_CURRENCY,
    days: overlay.days.map((day) => {
      const sourceUnitPrice = day.sourceUnitPrice ?? day.unitPrice;
      const sourceCurrency =
        (day.sourceCurrency || day.currency || "USD").trim().toUpperCase() || "USD";
      const presented = toPresentment(day.unitPrice, day.currency);
      return {
        ...day,
        sourceUnitPrice,
        sourceCurrency,
        unitPrice: day.unitPrice > 0 ? presented.amount : day.unitPrice,
        currency: presented.currency,
      };
    }),
  };
}

async function fetchCrmCatalogOnce(): Promise<CrmCatalogItem[]> {
  const response = await crmAdgpFetch("/catalog", { signal: AbortSignal.timeout(FETCH_MS) });
  if (!response.ok) {
    throw new Error(`CRM catalog rejected ${response.status}`);
  }
  const body = (await response.json()) as { packages?: CrmCatalogItem[] };
  return Array.isArray(body.packages) ? body.packages : [];
}

export async function fetchCrmCatalog(options?: { live?: boolean }): Promise<CrmCatalogItem[]> {
  if (!isCrmCatalogConfigured()) return [];
  const live = options?.live === true;
  if (
    !live &&
    catalogCache &&
    catalogCache.items.length > 0 &&
    Date.now() - catalogCache.at < CACHE_MS
  ) {
    return catalogCache.items;
  }
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const items = await fetchCrmCatalogOnce();
      if (items.length > 0) catalogCache = { at: Date.now(), items };
      return items;
    } catch (error) {
      lastError = error;
    }
  }
  console.error("[catalog] CRM catalog failed", lastError);
  return catalogCache?.items ?? [];
}

export function overlayForSlug(items: CrmCatalogItem[], slug: string): PackageOverlay {
  const days = dayOptionsFor(slug)
    .map((day) => items.find((item) => item.slug === slug && item.day === day))
    .filter((item): item is CrmCatalogItem => Boolean(item))
    .map((item) => {
      const sourceCurrency = (item.currency || "USD").trim().toUpperCase() || "USD";
      const unitPrice = websiteListUsd(slug, item.day) ?? item.unitPrice;
      const soldOut = isWebsiteSoldOut(slug, item.day);
      return {
        day: item.day,
        packageId: item.packageId,
        name: item.name,
        currency: sourceCurrency,
        unitPrice,
        sourceUnitPrice: unitPrice,
        sourceCurrency,
        sellable: soldOut ? 0 : item.sellable,
        buyable: soldOut ? false : item.buyable,
        reason: soldOut ? "sold_out" : item.reason,
      };
    });
  const priced = days.filter((day) => day.buyable && day.unitPrice > 0);
  const weekend = priced.find((day) => day.day === "3-day weekend");
  return {
    slug,
    days,
    fromPrice:
      weekend?.unitPrice ??
      (priced.length ? Math.min(...priced.map((day) => day.unitPrice)) : null),
    currency:
      weekend?.sourceCurrency || priced[0]?.sourceCurrency || days[0]?.sourceCurrency || "USD",
    anyBuyable: priced.length > 0,
  };
}

export async function loadPackageOverlay(
  slug: string,
  options?: { live?: boolean },
): Promise<PackageOverlay> {
  try {
    return overlayForSlug(await fetchCrmCatalog(options), slug);
  } catch (error) {
    console.error("[catalog] overlay failed", error);
    return { slug, days: [], fromPrice: null, currency: "USD", anyBuyable: false };
  }
}

export function preferredDayPrice(
  overlay: PackageOverlay,
): { amount: number; currency: string; sellable: number; buyable: boolean } | null {
  const preferred = overlay.days.find(
    (day) => day.day === "3-day weekend" && day.buyable && day.unitPrice > 0,
  );
  const fallback = overlay.days.find((day) => day.buyable && day.unitPrice > 0);
  const day = preferred ?? fallback;
  if (!day) return null;
  return {
    amount: day.unitPrice,
    currency: day.currency,
    sellable: day.sellable,
    buyable: day.buyable,
  };
}

export async function loadCatalogOverlays(options?: {
  live?: boolean;
}): Promise<Map<string, PackageOverlay>> {
  const items = await fetchCrmCatalog(options).catch(() => [] as CrmCatalogItem[]);
  const slugs = [...new Set(items.map((item) => item.slug))];
  return new Map(slugs.map((slug) => [slug, overlayForSlug(items, slug)]));
}
