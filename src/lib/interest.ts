import { getPackage } from "@/lib/packages";

export const INTEREST_IDS = [
  "velocity-terrace",
  "skybridge-terrace",
  "marsa-box",
  "paddock-club",
  "grandstand",
  "other-hospitality",
] as const;

export type InterestId = (typeof INTEREST_IDS)[number];

export const PADDOCK_VARIANTS = [
  { id: "standard", label: "Paddock Club" },
  { id: "team", label: "Team suite" },
  { id: "legend", label: "Legend" },
  { id: "house-44", label: "House 44" },
  { id: "not-sure", label: "Not sure yet" },
] as const;

export type PaddockVariantId = (typeof PADDOCK_VARIANTS)[number]["id"];

export const GRANDSTAND_CHOICES = [
  { id: "north", label: "North Grandstand" },
  { id: "south", label: "South Grandstand" },
  { id: "west", label: "West Grandstand" },
  { id: "not-sure", label: "Not sure yet" },
] as const;

export type GrandstandChoiceId = (typeof GRANDSTAND_CHOICES)[number]["id"];

export const DAY_PREFERENCES = [
  { id: "thursday", label: "Thursday" },
  { id: "friday", label: "Friday" },
  { id: "saturday", label: "Saturday" },
  { id: "sunday", label: "Sunday" },
  { id: "weekend", label: "Full weekend" },
  { id: "not-sure", label: "Not sure yet" },
] as const;

export type DayPreferenceId = (typeof DAY_PREFERENCES)[number]["id"];

export type InterestOption = {
  id: InterestId;
  number: string;
  name: string;
  headline: string;
  sub: string;
  image: string;
  packageSlug?: string;
};

export const INTEREST_OPTIONS: InterestOption[] = [
  {
    id: "velocity-terrace",
    number: "01",
    name: "Velocity Terrace",
    headline: "Sundowners at the sharp end",
    sub: "Open terrace over Turns 8–11, champagne and Yasalam access.",
    image: encodeURI("/gallery/velocity-161.jpg"),
    packageSlug: "velocity-terrace",
  },
  {
    id: "skybridge-terrace",
    number: "02",
    name: "Skybridge Terrace",
    headline: "Watch the race from above it",
    sub: "The only lounge built over the track. Cars pass beneath you.",
    image: encodeURI("/gallery/skybridge-181.jpg"),
    packageSlug: "skybridge-terrace",
  },
  {
    id: "marsa-box",
    number: "03",
    name: "Marsa Box",
    headline: "Covered marina lounge",
    sub: "Above the F2 garages — track, yachts and the W Hotel.",
    image: encodeURI("/gallery/marsa-049.jpg"),
    packageSlug: "marsa-box",
  },
  {
    id: "paddock-club",
    number: "04",
    name: "Paddock Club",
    headline: "Any type, on request",
    sub: "Official pit-lane hospitality. Team, Legend and House 44.",
    image: encodeURI("/gallery/paddock-race.jpg"),
    packageSlug: "paddock-club",
  },
  {
    id: "grandstand",
    number: "05",
    name: "Grandstand tickets",
    headline: "North, South or West",
    sub: "Turn 5 hairpin, Marsa Corner, or the longest straight.",
    image: encodeURI("/west grandstand/ADGP_Web_West_Grandstand_1920x694px_V2.jpg"),
  },
  {
    id: "other-hospitality",
    number: "06",
    name: "Other hospitality",
    headline: "Tables and suites",
    sub: "Official circuit hospitality we place as a Yas Marina onseller.",
    image: encodeURI("/gallery/paddock-garage.jpg"),
  },
];

const PACKAGE_TO_INTEREST: Record<string, InterestId> = {
  "velocity-terrace": "velocity-terrace",
  "skybridge-terrace": "skybridge-terrace",
  "marsa-box": "marsa-box",
  "paddock-club": "paddock-club",
  "club-58": "other-hospitality",
  "marina-views-brunch": "other-hospitality",
  "south-club": "other-hospitality",
  "south-grandstand": "grandstand",
  "north-grandstand": "grandstand",
  "west-grandstand": "grandstand",
};

export function isInterestId(value: string): value is InterestId {
  return (INTEREST_IDS as readonly string[]).includes(value);
}

export function parseInterestIds(raw: string[] | string | undefined): InterestId[] {
  const values = Array.isArray(raw) ? raw : raw ? raw.split(",") : [];
  const seen = new Set<InterestId>();
  for (const value of values) {
    const id = value.trim();
    if (isInterestId(id)) seen.add(id);
  }
  return [...seen];
}

export function interestIdForPackage(slug: string): InterestId {
  return PACKAGE_TO_INTEREST[slug] ?? "other-hospitality";
}

export function grandstandChoiceForPackage(slug: string): GrandstandChoiceId | undefined {
  if (slug === "north-grandstand") return "north";
  if (slug === "south-grandstand") return "south";
  if (slug === "west-grandstand") return "west";
  return undefined;
}

export function interestLabel(id: InterestId): string {
  return INTEREST_OPTIONS.find((option) => option.id === id)?.name ?? id;
}

export function paddockVariantLabel(id: string | undefined): string | undefined {
  return PADDOCK_VARIANTS.find((option) => option.id === id)?.label;
}

export function grandstandChoiceLabel(id: string | undefined): string | undefined {
  return GRANDSTAND_CHOICES.find((option) => option.id === id)?.label;
}

export function dayPreferenceLabel(id: string): string | undefined {
  return DAY_PREFERENCES.find((option) => option.id === id)?.label;
}

export function interestImage(id: InterestId): string {
  const option = INTEREST_OPTIONS.find((item) => item.id === id);
  if (option?.image) return option.image;
  const pkg = option?.packageSlug ? getPackage(option.packageSlug) : undefined;
  return pkg?.image ?? encodeURI("/gallery/skybridge-181.jpg");
}
