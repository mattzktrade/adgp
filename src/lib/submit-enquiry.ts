import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { buildAvailabilityLead, buildInterestLead } from "@/lib/crm-lead";
import { INTEREST_IDS } from "@/lib/interest";
import { notifyNewInterestLead } from "@/lib/notify-lead";
import { takeRateLimit } from "@/lib/rate-limit";

const availabilityInput = z.object({
  slug: z.string().trim().min(1).max(80),
  day: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(1).max(180),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(8).max(40),
  guests: z.number().int().min(1).max(200),
});

const interestInput = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(8).max(40),
  interests: z.array(z.enum(INTEREST_IDS)).min(1).max(6),
  guests: z.number().int().min(1).max(200).optional(),
  company: z.string().trim().max(180).optional(),
  days: z.array(z.string().trim().min(1).max(40)).max(6).optional(),
  notes: z.string().trim().max(2000).optional(),
  paddockVariant: z.string().trim().max(40).optional(),
  grandstandChoice: z.string().trim().max(40).optional(),
  marketingOptIn: z.boolean(),
  privacyAccepted: z.literal(true),
  utm: z
    .object({
      utm_source: z.string().trim().max(120).optional(),
      utm_medium: z.string().trim().max(120).optional(),
      utm_campaign: z.string().trim().max(120).optional(),
      utm_content: z.string().trim().max(180).optional(),
      fbclid: z.string().trim().max(240).optional(),
    })
    .optional(),
  landingUrl: z.string().trim().max(500).optional(),
});

const CRM_LEAD_WEBHOOK_URL = "https://zk-sports.trade/api/webhooks/marketing-lead";

async function postMarketingLead(body: unknown, logLabel: string) {
    const secret = process.env["CRM_LEAD_WEBHOOK_SECRET"]?.trim();
    const url = process.env["CRM_LEAD_WEBHOOK_URL"]?.trim() || CRM_LEAD_WEBHOOK_URL;
  if (!secret) {
    console.error(`[${logLabel}] CRM_LEAD_WEBHOOK_SECRET is not set`);
    return { ok: false as const, message: "We couldn't send that just now. Please try again in a moment." };
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-webhook-secret": secret,
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error(`[${logLabel}] CRM request failed`, error);
    return { ok: false as const, message: "We couldn't send that just now. Please try again in a moment." };
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(`[${logLabel}] CRM rejected the enquiry`, response.status, detail.slice(0, 500));
    return { ok: false as const, message: "We couldn't send that just now. Please try again in a moment." };
  }

  return { ok: true as const };
}

export const submitAvailabilityRequest = createServerFn({ method: "POST" })
  .validator(availabilityInput)
  .handler(async ({ data }) => {
    if (!takeRateLimit("enquiry", 5, 10 * 60_000)) {
      return { ok: false as const, message: "Too many requests. Please wait a few minutes, or email or WhatsApp us directly." };
    }
    const lead = buildAvailabilityLead({
      ...data,
      leadId: `adgp-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    });
    if (!lead.ok) return lead;
    return postMarketingLead(lead.body, "availability");
  });

export const submitInterestRegistration = createServerFn({ method: "POST" })
  .validator(interestInput)
  .handler(async ({ data }) => {
    if (!takeRateLimit("enquiry", 5, 10 * 60_000)) {
      return { ok: false as const, message: "Too many requests. Please wait a few minutes, or email or WhatsApp us directly." };
    }
    const lead = buildInterestLead({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      interests: data.interests,
      guests: data.guests,
      company: data.company,
      days: data.days,
      notes: data.notes,
      paddockVariant: data.paddockVariant,
      grandstandChoice: data.grandstandChoice,
      marketingOptIn: data.marketingOptIn,
      utm: data.utm,
      landingUrl: data.landingUrl,
      leadId: `adgp-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    });
    if (!lead.ok) return lead;

    const posted = await postMarketingLead(lead.body, "interest");
    if (!posted.ok) return posted;

    await notifyNewInterestLead(lead.body);
    return { ok: true as const };
  });
