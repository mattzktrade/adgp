/** Production host for this app. Override in env when DNS is pointed. */
const rawSiteUrl = (import.meta.env["VITE_SITE_URL"] as string | undefined)?.trim();

export const SITE_URL = (rawSiteUrl || "https://abudhabi.zk-sports.com").replace(/\/$/, "");

export const BRAND = {
  legalName: "ZK Sports & Entertainment",
  shortName: "ZK Sports",
  collection: "ZK Hospitality Collection",
  description:
    "Official Abu Dhabi Grand Prix 2027 hospitality and tickets from ZK Sports & Entertainment — an F1® Paddock Club™ Authorised Distributor and Yas Marina Circuit Official On-Seller. Register your interest for Yas Marina.",
  credentials:
    "F1® Paddock Club™ Authorised Distributor and Yas Marina Circuit Official On-Seller.",
  parentUrl: "https://www.zk-sports.com",
  onsellerListUrl: "https://www.yasmarinacircuit.com/en/onsellers",
  logoPath: "/ZK%20white%20logo.png",
  defaultOgPath: "/gallery/skybridge-181.jpg",
  defaultOgAlt: "Skybridge Terrace over Yas Marina Circuit at the Abu Dhabi Grand Prix",
  responseTime: "one working day",
  sameAs: ["https://www.zk-sports.com", "https://www.yasmarinacircuit.com/en/onsellers"],
} as const;

export const CONTACT_EMAIL = "samantha@zk-sports.com";
export const CONTACT_WHATSAPP_LABEL = "+971 55 608 9074";
export const CONTACT_WHATSAPP_HREF = "https://wa.me/971556089074";

export const PATHS = {
  home: "/",
  packages: "/packages",
  compare: "/compare",
  guides: "/guides",
  paddockClub: "/guides/paddock-club",
  seats: "/guides/yas-marina-seats",
  howToBuy: "/guides/how-to-buy",
  corporate: "/corporate",
  officialAccess: "/official-access",
  faq: "/faq",
  privacy: "/privacy",
} as const;

/** Homepage register form. Optional interest id pre-ticks a product. */
export function registerHref(interest?: string) {
  const query = interest ? `?interest=${encodeURIComponent(interest)}` : "";
  return `/${query}#register`;
}

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalised = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalised}`;
}

export function packagePath(slug: string): string {
  return `/packages/${slug}`;
}

export function packagePromoUrl(slug: string, code: string): string {
  const promo = code.trim().toUpperCase();
  return `${absoluteUrl(packagePath(slug))}?promo=${encodeURIComponent(promo)}`;
}
