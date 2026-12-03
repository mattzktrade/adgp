import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { isWebsiteSoldOut, loadPackageOverlay, WEBSITE_SOLD_OUT_MESSAGE } from "@/lib/crm-catalog";
import {
  crmAdgpFetch,
  isCheckoutReady,
  isCrmCatalogConfigured,
  type CrmHold,
  type CrmOrderLookup,
} from "@/lib/crm-client";
import { PRESENTMENT_CURRENCY, stripeAedUnitAmount, toPresentment, usdToAed } from "@/lib/money";
import { dayOptionsFor, getPackage } from "@/lib/packages";
import { applyPromoCode, promoErrorIfInvalid, type PromoQuote } from "@/lib/promo";
import { takeRateLimit } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";
import { fulfillCheckoutSession } from "@/lib/stripe-webhook";

const sessionIdInput = z.object({
  sessionId: z
    .string()
    .trim()
    .regex(/^cs_(test|live)_[A-Za-z0-9]{10,200}$/),
});

const PUBLIC_ORDER_FIELDS = [
  "orderReference",
  "dealReference",
  "packageName",
  "day",
  "guests",
  "totalAmount",
  "currency",
] as const;

/** Only these fields reach the browser, whatever else the CRM adds to its response. */
function publicOrder(body: CrmOrderLookup): Omit<CrmOrderLookup, "orderId"> {
  const order: Omit<CrmOrderLookup, "orderId"> = { pending: body.pending };
  for (const key of PUBLIC_ORDER_FIELDS) {
    if (body[key] !== undefined) Object.assign(order, { [key]: body[key] });
  }
  return customerFacingOrder(order);
}

function customerFacingOrder<
  T extends { totalAmount?: number; currency?: string; guests?: number },
>(order: T, stripe?: { amount_total?: number | null; currency?: string | null }): T {
  if (stripe?.amount_total != null && stripe.currency) {
    return {
      ...order,
      totalAmount: stripe.amount_total / 100,
      currency: stripe.currency.toUpperCase(),
    };
  }
  if (order.totalAmount == null) return order;
  const currency = (order.currency || "USD").trim().toUpperCase();
  const guests = order.guests;
  if (currency === "USD" && guests && guests > 0) {
    return {
      ...order,
      totalAmount: usdToAed(order.totalAmount / guests) * guests,
      currency: PRESENTMENT_CURRENCY,
    };
  }
  const presented = toPresentment(order.totalAmount, order.currency);
  return {
    ...order,
    totalAmount: presented.amount,
    currency: presented.currency || PRESENTMENT_CURRENCY,
  };
}

const checkoutInput = z.object({
  slug: z.string().trim().min(1).max(80),
  day: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(1).max(180),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(8).max(40),
  guests: z.number().int().min(1).max(200),
  promoCode: z.string().trim().max(40).optional(),
});

function stripeSecret(): string {
  return process.env.STRIPE_SECRET_KEY?.trim() || "";
}

export function checkoutReady(): boolean {
  return isCheckoutReady();
}

async function createStripeSession(input: {
  hold: CrmHold;
  slug: string;
  day: string;
  fullName: string;
  email: string;
  phone: string;
  guests: number;
  paidUnitPrice: number;
  listUnitPrice?: number;
  promoPercent?: number | null;
  promoCode?: string | null;
}): Promise<{ ok: true; url: string; sessionId: string } | { ok: false; message: string }> {
  const secret = stripeSecret();
  if (!secret) return { ok: false, message: "Checkout is not configured yet." };
  const Stripe = (await import("stripe")).default;
  const stripe = new Stripe(secret);
  const expiresAt = Math.max(
    Math.floor(Date.now() / 1000) + 30 * 60,
    Math.floor(Date.parse(input.hold.expiresAt) / 1000) || 0,
  );
  const promoNote = input.promoCode ? `${input.promoCode} applied` : null;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    success_url: `${SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/checkout/cancel?slug=${encodeURIComponent(input.slug)}`,
    customer_email: input.email,
    phone_number_collection: { enabled: true },
    billing_address_collection: "required",
    expires_at: expiresAt,
    line_items: [
      {
        quantity: input.guests,
        price_data: {
          currency: "aed",
          unit_amount: stripeAedUnitAmount(input.paidUnitPrice, {
            listUsd: input.listUnitPrice,
            percent: input.promoPercent,
          }),
          product_data: {
            name: `${input.hold.packageName} — Abu Dhabi GP 2026`,
            description: [input.day, promoNote].filter(Boolean).join(" · "),
          },
        },
      },
    ],
    metadata: {
      holdId: input.hold.holdId,
      packageId: input.hold.packageId,
      slug: input.slug,
      day: input.day,
      guests: String(input.guests),
      unitPrice: String(input.hold.unitPrice),
      paidUnitPrice: String(input.paidUnitPrice),
      promoCode: input.promoCode || "",
      currency: input.hold.currency,
      fullName: input.fullName,
      phone: input.phone,
    },
  });
  if (!session.url || !session.id)
    return { ok: false, message: "Stripe did not return a checkout URL." };
  return { ok: true, url: session.url, sessionId: session.id };
}

export const createCheckoutSession = createServerFn({ method: "POST" })
  .validator(checkoutInput)
  .handler(async ({ data }) => {
    if (!checkoutReady()) {
      return {
        ok: false as const,
        message: "Online checkout is not available yet. Contact us and we will place this for you.",
      };
    }
    if (!takeRateLimit("checkout", 8, 10 * 60_000)) {
      return {
        ok: false as const,
        message:
          "Too many checkout attempts. Please wait a few minutes, or contact us and we will place this for you.",
      };
    }
    const pkg = getPackage(data.slug);
    if (!pkg) return { ok: false as const, message: "That package is not available." };
    if (pkg.slug === "paddock-club") {
      return {
        ok: false as const,
        message:
          "Paddock Club is sold through our team. Contact us and we will confirm what is left.",
      };
    }
    if (!dayOptionsFor(pkg.slug).includes(data.day)) {
      return { ok: false as const, message: "Choose one of the available days." };
    }
    if (isWebsiteSoldOut(data.slug, data.day)) {
      return { ok: false as const, message: WEBSITE_SOLD_OUT_MESSAGE };
    }
    const promoReject = promoErrorIfInvalid(data.promoCode, pkg.slug, data.day);
    if (promoReject) return { ok: false as const, message: promoReject };

    let quote: PromoQuote = {
      ok: true,
      applied: false,
      code: null,
      label: null,
      listUnitPrice: 0,
      unitPrice: 0,
      savings: 0,
      percent: null,
    };
    try {
      const overlay = await loadPackageOverlay(data.slug, { live: true });
      const listed = overlay.days.find(
        (item) => item.day === data.day && item.buyable && item.unitPrice > 0,
      );
      if (listed) {
        const priced = applyPromoCode({
          code: data.promoCode,
          slug: pkg.slug,
          day: data.day,
          unitPrice: listed.unitPrice,
          currency: listed.currency,
        });
        if (!priced.ok) return { ok: false as const, message: priced.message };
        quote = priced;
      } else {
        const row = overlay.days.find((item) => item.day === data.day);
        if (row && !row.buyable) {
          return {
            ok: false as const,
            message:
              row.reason === "sold_out"
                ? WEBSITE_SOLD_OUT_MESSAGE
                : "This package is arranged with a consultant. Email or WhatsApp us and we will confirm what is left.",
          };
        }
      }
    } catch (error) {
      console.error("[checkout] promo catalog failed", error);
    }

    let holdResponse: Response;
    try {
      holdResponse = await crmAdgpFetch("/holds", {
        method: "POST",
        body: JSON.stringify({
          slug: data.slug,
          day: data.day,
          guests: data.guests,
          ...(quote.unitPrice > 0 ? { unitPrice: quote.unitPrice } : {}),
          ...(quote.applied ? { promoCode: quote.code } : {}),
        }),
      });
    } catch (error) {
      console.error("[checkout] hold failed", error);
      return {
        ok: false as const,
        message: "We couldn't reserve those seats just now. Please try again in a moment.",
      };
    }
    if (!holdResponse.ok) {
      const detail = await holdResponse.text().catch(() => "");
      console.error("[checkout] CRM rejected hold", holdResponse.status, detail.slice(0, 400));
      if (holdResponse.status === 409) {
        return {
          ok: false as const,
          message:
            "We don't have that many seats left for this day. Try fewer guests, or contact us by email or WhatsApp and we'll do our best to arrange more.",
        };
      }
      return {
        ok: false as const,
        message: "We couldn't reserve those seats just now. Please try again in a moment.",
      };
    }
    const holdBody = (await holdResponse.json()) as { hold?: CrmHold };
    const hold = holdBody.hold;
    if (!hold?.holdId)
      return { ok: false as const, message: "We couldn't reserve those seats just now." };

    if (!quote.applied && data.promoCode) {
      const priced = applyPromoCode({
        code: data.promoCode,
        slug: pkg.slug,
        day: data.day,
        unitPrice: hold.unitPrice,
        currency: hold.currency,
      });
      if (!priced.ok) {
        await crmAdgpFetch("/holds/release", {
          method: "POST",
          body: JSON.stringify({ holdId: hold.holdId }),
        }).catch(() => undefined);
        return { ok: false as const, message: priced.message };
      }
      quote = priced;
    }
    const paidUnitPrice = quote.applied
      ? Math.min(quote.unitPrice, hold.unitPrice)
      : hold.unitPrice;

    try {
      const session = await createStripeSession({
        hold,
        slug: data.slug,
        day: data.day,
        fullName: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        guests: data.guests,
        paidUnitPrice,
        listUnitPrice:
          quote.applied && quote.listUnitPrice > 0 ? quote.listUnitPrice : paidUnitPrice,
        promoPercent: quote.percent,
        promoCode: quote.code,
      });
      if (!session.ok) {
        await crmAdgpFetch("/holds/release", {
          method: "POST",
          body: JSON.stringify({ holdId: hold.holdId }),
        }).catch(() => undefined);
        return session;
      }
      await crmAdgpFetch("/holds", {
        method: "POST",
        body: JSON.stringify({ holdId: hold.holdId, stripeSessionId: session.sessionId }),
      }).catch((error) => console.error("[checkout] attach session failed", error));
      return { ok: true as const, url: session.url };
    } catch (error) {
      console.error("[checkout] stripe session failed", error);
      await crmAdgpFetch("/holds/release", {
        method: "POST",
        body: JSON.stringify({ holdId: hold.holdId }),
      }).catch(() => undefined);
      return {
        ok: false as const,
        message: "We couldn't start card payment just now. Please try again in a moment.",
      };
    }
  });

export const lookupCheckoutOrder = createServerFn({ method: "GET" })
  .validator(sessionIdInput)
  .handler(async ({ data }) => {
    if (!isCrmCatalogConfigured()) return { ok: true as const, pending: true };
    try {
      const response = await crmAdgpFetch(
        `/orders?stripeSessionId=${encodeURIComponent(data.sessionId)}`,
      );
      if (!response.ok) return { ok: true as const, pending: true };
      const body = (await response.json()) as CrmOrderLookup;
      return { ok: true as const, ...publicOrder(body) };
    } catch (error) {
      console.error("[checkout] lookup failed", error);
      return { ok: true as const, pending: true };
    }
  });

export const confirmPaidCheckout = createServerFn({ method: "POST" })
  .validator(sessionIdInput)
  .handler(async ({ data }) => {
    if (
      !isCrmCatalogConfigured() ||
      !stripeSecret() ||
      !takeRateLimit("confirm", 20, 10 * 60_000)
    ) {
      return { ok: true as const, pending: true as const };
    }
    try {
      const existing = await crmAdgpFetch(
        `/orders?stripeSessionId=${encodeURIComponent(data.sessionId)}`,
      );
      if (existing.ok) {
        const body = (await existing.json()) as CrmOrderLookup;
        if (!body.pending && body.orderReference) {
          return { ok: true as const, ...publicOrder(body), pending: false as const };
        }
      }
    } catch (error) {
      console.error("[checkout] pre-confirm lookup failed", error);
    }

    try {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(stripeSecret());
      const session = await stripe.checkout.sessions.retrieve(data.sessionId, {
        expand: ["customer_details"],
      });
      if (session.payment_status !== "paid") {
        return { ok: true as const, pending: true as const };
      }
      const fulfilled = await fulfillCheckoutSession(session);
      if (!fulfilled.ok) {
        console.error("[checkout] confirm commit failed", fulfilled.message);
        return {
          ok: false as const,
          pending: true as const,
          message: "We received your payment and are confirming the booking now.",
        };
      }
      try {
        const lookup = await crmAdgpFetch(
          `/orders?stripeSessionId=${encodeURIComponent(data.sessionId)}`,
        );
        if (lookup.ok) {
          const body = (await lookup.json()) as CrmOrderLookup;
          if (!body.pending && body.orderReference) {
            return {
              ok: true as const,
              ...customerFacingOrder(publicOrder(body), session),
              pending: false as const,
            };
          }
        }
      } catch (error) {
        console.error("[checkout] post-confirm lookup failed", error);
      }
      return {
        ok: true as const,
        pending: false as const,
        orderId: fulfilled.orderId,
        orderReference: fulfilled.orderReference,
        dealReference: fulfilled.dealReference,
        packageName: fulfilled.packageName,
        guests: fulfilled.guests,
        ...customerFacingOrder(
          { totalAmount: fulfilled.totalAmount, currency: fulfilled.currency },
          session,
        ),
      };
    } catch (error) {
      console.error("[checkout] confirm failed", error);
      return {
        ok: false as const,
        pending: true as const,
        message: "We received your payment and are confirming the booking now.",
      };
    }
  });
