import {
  dayPreferenceLabel,
  grandstandChoiceLabel,
  interestLabel,
  paddockVariantLabel,
  parseInterestIds,
  type InterestId,
} from "@/lib/interest";
import { dayOptionsFor, getPackage } from "@/lib/packages";

/** Sam Townsend. Marketing enquiries assigned here are picked up by the follow-up sequence. */
export const MARKETING_OWNER_EMAIL = "samantha@zk-sports.com";

const CRM_PACKAGE_STEM: Record<string, string> = {
  "skybridge-terrace": "Skybridge Terrace",
  "marsa-box": "Marsa Box by ZK",
  "velocity-terrace": "Velocity Terrace",
  "paddock-club": "Paddock Club",
  "club-58": "Club 58",
  "marina-views-brunch": "Marina Views Brunch",
  "south-club": "South Club",
  "south-grandstand": "South Grandstand Tickets",
  "north-grandstand": "North Grandstand Tickets",
  "west-grandstand": "West Grandstand Tickets",
};

/** Catalog title the CRM already uses, including the day the guest asked for. */
export function catalogPackageName(slug: string, day: string, publicName: string): string {
  const stem = CRM_PACKAGE_STEM[slug] ?? publicName;
  if (day === "Friday" || day === "Saturday" || day === "Sunday") return `${day} ${stem}`;
  return `3 Day ${stem}`;
}

export type AvailabilityLeadInput = {
  slug: string;
  day: string;
  fullName: string;
  email: string;
  phone: string;
  guests: number;
  leadId: string;
  createdAt: string;
};

export function buildAvailabilityLead(input: AvailabilityLeadInput) {
  const pkg = getPackage(input.slug);
  if (!pkg) return { ok: false as const, message: "That package is not available." };
  const days = dayOptionsFor(pkg.slug);
  if (!days.includes(input.day)) return { ok: false as const, message: "Choose one of the available days." };
  const guests = Math.floor(input.guests);
  if (!Number.isFinite(guests) || guests < 1 || guests > 200) {
    return { ok: false as const, message: "Enter the number of guests." };
  }
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  if (!fullName) return { ok: false as const, message: "Enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false as const, message: "Enter a valid email." };
  if (phone.replace(/\D/g, "").length < 8) return { ok: false as const, message: "Enter a phone number with the country code." };

  return {
    ok: true as const,
    body: {
      leadId: input.leadId,
      createdAt: input.createdAt,
      origin: "website",
      ownerEmail: MARKETING_OWNER_EMAIL,
      campaign: {
        name: "Abu Dhabi GP 2026 website",
        formName: "Check availability",
      },
      contact: {
        fullName,
        email,
        phone,
      },
      interest: {
        package: catalogPackageName(pkg.slug, input.day, pkg.name),
        quantity: guests,
        event: "Abu Dhabi Grand Prix 2026",
      },
      answers: [
        { question: "Days", answer: input.day },
        { question: "Number of guests", answer: String(guests) },
      ],
      consent: {
        marketingOptIn: true,
      },
    },
  };
}

export const INTEREST_CAMPAIGN_NAME = "Abu Dhabi GP 2027 pre-registration";
export const INTEREST_FORM_NAME = "Register interest";
export const INTEREST_EVENT_NAME = "Abu Dhabi Grand Prix 2027";

export type InterestLeadInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  interests: string[];
  guests?: number | undefined;
  company?: string | undefined;
  days?: string[] | undefined;
  notes?: string | undefined;
  paddockVariant?: string | undefined;
  grandstandChoice?: string | undefined;
  marketingOptIn: boolean;
  utm?:
    | {
        utm_source?: string | undefined;
        utm_medium?: string | undefined;
        utm_campaign?: string | undefined;
        utm_content?: string | undefined;
        fbclid?: string | undefined;
      }
    | undefined;
  landingUrl?: string | undefined;
  leadId: string;
  createdAt: string;
};

export type InterestLeadBody = {
  leadId: string;
  createdAt: string;
  origin: "website";
  campaign: { name: string; formName: string };
  contact: { fullName: string; email: string; phone: string };
  interest: { package: string; quantity: number; event: string };
  answers: { question: string; answer: string }[];
  consent: { marketingOptIn: boolean };
};

function addAnswer(answers: { question: string; answer: string }[], question: string, answer: string | undefined) {
  const value = answer?.trim();
  if (value) answers.push({ question, answer: value });
}

export function buildInterestLead(input: InterestLeadInput): { ok: true; body: InterestLeadBody } | { ok: false; message: string } {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const interests = parseInterestIds(input.interests);
  if (!firstName) return { ok: false as const, message: "Enter your first name." };
  if (!lastName) return { ok: false as const, message: "Enter your last name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false as const, message: "Enter a valid email." };
  if (phone.replace(/\D/g, "").length < 8) return { ok: false as const, message: "Enter a phone number with the country code." };
  if (interests.length === 0) return { ok: false as const, message: "Choose at least one experience." };

  const guestsRaw = input.guests;
  const guests =
    guestsRaw === undefined || guestsRaw === null || Number.isNaN(Number(guestsRaw)) ? 1 : Math.floor(Number(guestsRaw));
  if (!Number.isFinite(guests) || guests < 1 || guests > 200) {
    return { ok: false as const, message: "Enter the number of guests." };
  }

  const fullName = `${firstName} ${lastName}`.replace(/\s+/g, " ").trim();
  const packageNames = interests.map((id) => interestLabel(id as InterestId)).join(", ");
  const dayLabels = (input.days ?? [])
    .map((id) => dayPreferenceLabel(id))
    .filter((label): label is string => Boolean(label));

  const answers: { question: string; answer: string }[] = [];
  addAnswer(answers, "Interests", packageNames);
  addAnswer(answers, "Number of guests", String(guests));
  addAnswer(answers, "Preferred days", dayLabels.join(", "));
  addAnswer(answers, "Company", input.company);
  addAnswer(answers, "Paddock Club type", paddockVariantLabel(input.paddockVariant));
  addAnswer(answers, "Grandstand", grandstandChoiceLabel(input.grandstandChoice));
  addAnswer(answers, "Notes", input.notes);
  addAnswer(answers, "Landing URL", input.landingUrl);
  const utm = input.utm;
  addAnswer(answers, "utm_source", utm?.utm_source);
  addAnswer(answers, "utm_medium", utm?.utm_medium);
  addAnswer(answers, "utm_campaign", utm?.utm_campaign);
  addAnswer(answers, "utm_content", utm?.utm_content);
  addAnswer(answers, "fbclid", utm?.fbclid);

  return {
    ok: true as const,
    body: {
      leadId: input.leadId,
      createdAt: input.createdAt,
      origin: "website",
      campaign: {
        name: INTEREST_CAMPAIGN_NAME,
        formName: INTEREST_FORM_NAME,
      },
      contact: {
        fullName,
        email,
        phone,
      },
      interest: {
        package: packageNames,
        quantity: guests,
        event: INTEREST_EVENT_NAME,
      },
      answers,
      consent: {
        marketingOptIn: Boolean(input.marketingOptIn),
      },
    },
  };
}

