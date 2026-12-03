import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { ContactUs } from "@/components/site/ContactUs";
import { PhoneField } from "@/components/site/PhoneField";
import { trackBeginCheckout, trackGenerateLead } from "@/lib/analytics";
import { createCheckoutSession } from "@/lib/checkout";
import {
  availabilityLabel,
  formatPresentment,
  formatPresentmentPaid,
  WEBSITE_SOLD_OUT_MESSAGE,
  type DayAvailability,
  type PackageOverlay,
} from "@/lib/crm-catalog";
import { PRESENTMENT_CURRENCY, presentmentPaidAed } from "@/lib/money";
import { dayLabelFor, dayOptionsFor, type Pkg } from "@/lib/packages";
import {
  applyPromoCode,
  landingPromoFor,
  normalizePromoCode,
  presentmentPromoLabel,
  type PromoQuote,
} from "@/lib/promo";
import { CONTACT_EMAIL, CONTACT_WHATSAPP_HREF, CONTACT_WHATSAPP_LABEL, PATHS } from "@/lib/site";
import { submitAvailabilityRequest } from "@/lib/submit-enquiry";

const field =
  "w-full border-b border-input bg-transparent py-3 text-base outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary";

function sourcePrice(day: DayAvailability | null): { amount: number; currency: string } {
  if (!day) return { amount: 0, currency: "USD" };
  return {
    amount: day.sourceUnitPrice ?? day.unitPrice,
    currency: (day.sourceCurrency || day.currency || "USD").trim().toUpperCase() || "USD",
  };
}

function checkoutStartState(
  slug: string,
  overlay: PackageOverlay,
  initialPromoCode?: string | null,
) {
  const options = dayOptionsFor(slug);
  const landing = landingPromoFor(initialPromoCode, slug);
  const firstBuyable =
    options.find((dayKey) =>
      overlay.days.some((item) => item.day === dayKey && item.buyable && item.unitPrice > 0),
    ) ?? options[0]!;
  const day = landing?.day && options.includes(landing.day) ? landing.day : firstBuyable;
  const selected = overlay.days.find((item) => item.day === day) ?? null;
  if (!landing) {
    return {
      day,
      promo: null as PromoQuote | null,
      promoInput: "",
      promoError: null as string | null,
    };
  }
  const promoInput = landing.code;
  if (!selected?.buyable || !selected.unitPrice) {
    return {
      day,
      promo: null,
      promoInput,
      promoError: "This code is not valid for the selected day.",
    };
  }
  const priced = sourcePrice(selected);
  const result = applyPromoCode({
    code: landing.code,
    slug,
    day,
    unitPrice: priced.amount,
    currency: priced.currency,
  });
  if (!result.ok) return { day, promo: null, promoInput, promoError: result.message };
  return {
    day,
    promo: result.applied ? result : null,
    promoInput,
    promoError: result.applied ? null : "Enter a discount code.",
  };
}

function dayOptionPrice(
  slug: string,
  dayKey: string,
  option: DayAvailability | undefined,
  promo: PromoQuote | null,
): { list: string; paid: string; discounted: boolean } | null {
  if (!option?.buyable || !(option.unitPrice > 0)) return null;
  const priced = sourcePrice(option);
  const list = formatPresentment(priced.amount, priced.currency);
  if (promo?.applied && promo.code) {
    const quoted = applyPromoCode({
      code: promo.code,
      slug,
      day: dayKey,
      unitPrice: priced.amount,
      currency: priced.currency,
    });
    if (quoted.ok && quoted.applied) {
      return {
        list,
        paid: formatPresentmentPaid(quoted.listUnitPrice, quoted.unitPrice, quoted.percent),
        discounted: true,
      };
    }
  }
  return { list, paid: list, discounted: false };
}

export function CheckoutPanel({
  pkg,
  overlay,
  checkoutEnabled,
  initialPromoCode,
}: {
  pkg: Pkg;
  overlay: PackageOverlay;
  checkoutEnabled: boolean;
  initialPromoCode?: string | null;
}) {
  const dayOptions = dayOptionsFor(pkg.slug);
  const started = checkoutStartState(pkg.slug, overlay, initialPromoCode);
  const [day, setDay] = useState(started.day);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [guests, setGuests] = useState("1");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [promoInput, setPromoInput] = useState(started.promoInput);
  const [promo, setPromo] = useState<PromoQuote | null>(started.promo);
  const [promoError, setPromoError] = useState<string | null>(started.promoError);

  useEffect(() => {
    const next = checkoutStartState(pkg.slug, overlay, initialPromoCode);
    setDay(next.day);
    setSent(false);
    setError(null);
    setPromoInput(next.promoInput);
    setPromo(next.promo);
    setPromoError(next.promoError);
    // Overlay identity can change on catalog refresh; only re-seed from the URL/package.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkg.slug, initialPromoCode]);

  const selected = useMemo(
    () => overlay.days.find((item) => item.day === day) ?? null,
    [overlay.days, day],
  );
  const guestCount = Number(guests);
  const canBuy = checkoutEnabled && Boolean(selected?.buyable) && pkg.slug !== "paddock-club";
  const soldOut = Boolean(selected && !selected.buyable && selected.reason === "sold_out");
  const sourced = sourcePrice(selected);
  const listUnitPrice = selected?.buyable ? sourced.amount : overlay.fromPrice;
  const listCurrency = selected?.buyable ? sourced.currency : overlay.currency;
  const validGuests = Number.isInteger(guestCount) && guestCount > 0;
  const chargedUnitPrice = promo?.applied ? promo.unitPrice : listUnitPrice;
  const listTotal =
    selected?.buyable && validGuests && listUnitPrice ? listUnitPrice * guestCount : null;
  const total =
    selected?.buyable && validGuests && chargedUnitPrice ? chargedUnitPrice * guestCount : null;
  const unitPrice = chargedUnitPrice;
  const displayCurrency = listCurrency;
  const paidLabel =
    listUnitPrice != null && chargedUnitPrice != null
      ? formatPresentmentPaid(listUnitPrice, chargedUnitPrice, promo?.percent)
      : null;
  const totalLabel =
    listUnitPrice != null && chargedUnitPrice != null && validGuests
      ? formatPresentmentPaid(listUnitPrice, chargedUnitPrice, promo?.percent, guestCount)
      : null;
  const stockLimit = canBuy && selected ? Math.max(1, Math.min(200, selected.sellable)) : null;
  const maxGuests = stockLimit ?? 200;
  const [limitHit, setLimitHit] = useState(false);

  useEffect(() => {
    setLimitHit(false);
    if (stockLimit !== null && Number(guests) > stockLimit) setGuests(String(stockLimit));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stockLimit]);

  useEffect(() => {
    if (!promo?.code) return;
    if (!selected?.buyable || !selected.unitPrice) {
      setPromo(null);
      setPromoError("This code is not valid for the selected day.");
      return;
    }
    const priced = sourcePrice(selected);
    const result = applyPromoCode({
      code: promo.code,
      slug: pkg.slug,
      day,
      unitPrice: priced.amount,
      currency: priced.currency,
    });
    if (!result.ok) {
      setPromo(null);
      setPromoError(result.message);
      return;
    }
    setPromo(result.applied ? result : null);
    setPromoError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    day,
    pkg.slug,
    promo?.code,
    selected?.buyable,
    selected?.unitPrice,
    selected?.sourceUnitPrice,
    selected?.sourceCurrency,
    selected?.currency,
  ]);

  const applyTypedPromo = () => {
    if (!selected?.buyable || !selected.unitPrice) {
      setPromo(null);
      setPromoError("Choose an available day before applying a code.");
      return false;
    }
    const priced = sourcePrice(selected);
    const result = applyPromoCode({
      code: promoInput,
      slug: pkg.slug,
      day,
      unitPrice: priced.amount,
      currency: priced.currency,
    });
    if (!result.ok) {
      setPromo(null);
      setPromoError(result.message);
      return false;
    }
    setPromo(result.applied ? result : null);
    setPromoError(result.applied ? null : "Enter a discount code.");
    if (result.applied) {
      setPromoInput(result.code || promoInput);
      setError(null);
    }
    return result.ok;
  };

  const clearPromo = () => {
    setPromo(null);
    setPromoInput("");
    setPromoError(null);
  };

  const changeGuests = (next: number) => {
    if (stockLimit !== null && next > stockLimit) {
      setGuests(String(stockLimit));
      setLimitHit(true);
      return;
    }
    setLimitHit(false);
    setGuests(String(Math.min(200, Math.max(1, next))));
  };

  return (
    <div className="border border-border bg-card">
      <div className="kerb h-1 w-full" />
      <div className="p-7">
        {sent ? (
          <div className="py-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-xl text-primary-foreground">
              ✓
            </div>
            <div className="display mt-6 text-4xl">Request received</div>
            <p className="mt-3 text-muted-foreground">
              A ZK hospitality consultant will be in touch shortly with availability for {pkg.name}.
            </p>
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (pending) return;
              if (!phone) {
                setError("Choose your country and enter your mobile number.");
                return;
              }
              if (!validGuests) {
                setError("Enter how many guests you are booking for.");
                return;
              }
              setPending(true);
              setError(null);
              try {
                if (canBuy) {
                  const typedCode = normalizePromoCode(promoInput);
                  let checkoutPromo = promo;
                  if (typedCode && typedCode !== promo?.code) {
                    const next = applyPromoCode({
                      code: typedCode,
                      slug: pkg.slug,
                      day,
                      unitPrice: sourcePrice(selected).amount,
                      currency: sourcePrice(selected).currency,
                    });
                    if (!next.ok) {
                      setPromo(null);
                      setPromoError(next.message);
                      setError(next.message);
                      return;
                    }
                    checkoutPromo = next.applied ? next : null;
                    setPromo(checkoutPromo);
                    setPromoError(null);
                  }
                  const listEach = sourcePrice(selected).amount;
                  const payEach = checkoutPromo?.applied ? checkoutPromo.unitPrice : listEach;
                  const payAed =
                    presentmentPaidAed(listEach, payEach, checkoutPromo?.percent) * guestCount;
                  trackBeginCheckout({
                    packageName: pkg.name,
                    day,
                    guests: guestCount,
                    value: payAed,
                    currency: PRESENTMENT_CURRENCY,
                  });
                  const result = await createCheckoutSession({
                    data: {
                      slug: pkg.slug,
                      day,
                      fullName,
                      email,
                      phone,
                      guests: guestCount,
                      promoCode: checkoutPromo?.code || typedCode || undefined,
                    },
                  });
                  if (!result.ok) {
                    setError(result.message);
                    return;
                  }
                  window.location.href = result.url;
                  return;
                }
                if (checkoutEnabled) {
                  setError(
                    "This package is arranged with a consultant. Email or WhatsApp us and we will confirm what is left.",
                  );
                  return;
                }
                const result = await submitAvailabilityRequest({
                  data: {
                    slug: pkg.slug,
                    day,
                    fullName,
                    email,
                    phone,
                    guests: guestCount,
                  },
                });
                if (!result.ok) {
                  setError(result.message);
                  return;
                }
                trackGenerateLead({
                  packageName: pkg.name,
                  day,
                  guests: guestCount,
                  currency: PRESENTMENT_CURRENCY,
                });
                setSent(true);
              } catch {
                setError("We couldn't send that just now. Please try again in a moment.");
              } finally {
                setPending(false);
              }
            }}
          >
            <div className="eyebrow text-muted-foreground">
              {canBuy ? "Buy your seats" : soldOut ? "Sold out" : "Get in touch"}
            </div>
            <div className="display mt-2 text-3xl">{pkg.name}</div>
            {canBuy && unitPrice ? (
              <div className="mt-5">
                {promo?.applied && listUnitPrice && listUnitPrice !== unitPrice ? (
                  <div className="text-lg text-muted-foreground line-through">
                    {formatPresentment(listUnitPrice, displayCurrency)}
                  </div>
                ) : null}
                <div className="font-display text-5xl leading-none">
                  {paidLabel ?? formatPresentment(unitPrice, displayCurrency)}
                </div>
                <div className="mt-2 text-sm text-muted-foreground">
                  {`Per guest · ${dayLabelFor(pkg.slug, day)}`}
                  {promo?.applied ? ` · ${promo.code}` : ""}
                </div>
              </div>
            ) : (
              <div className="mt-3 text-sm text-muted-foreground">
                {soldOut
                  ? "This day is sold out"
                  : "Live allocation · contact us for Paddock Club and sold-out dates"}
              </div>
            )}
            {selected ? (
              <div className="mt-2 text-sm text-muted-foreground">
                {availabilityLabel(selected.sellable, selected.buyable)}
              </div>
            ) : null}

            <div className="mt-7 grid grid-cols-2 gap-2">
              {dayOptions.map((d) => {
                const option = overlay.days.find((item) => item.day === d);
                const priced = dayOptionPrice(pkg.slug, d, option, promo);
                return (
                  <button
                    type="button"
                    key={d}
                    disabled={pending}
                    onClick={() => setDay(d)}
                    className={`border px-3 py-3 text-left transition-colors disabled:opacity-60 ${dayOptions.length === 1 ? "col-span-2" : ""} ${day === d ? "border-primary bg-primary/10 text-foreground" : "border-input text-muted-foreground hover:border-foreground/40"}`}
                  >
                    <div className="text-sm">{dayLabelFor(pkg.slug, d)}</div>
                    {priced ? (
                      priced.discounted ? (
                        <div className="mt-1">
                          <div className="text-xs text-muted-foreground line-through">
                            {priced.list}
                          </div>
                          <div className="font-display text-lg text-foreground">{priced.paid}</div>
                        </div>
                      ) : (
                        <div className="mt-1 font-display text-lg text-foreground">
                          {priced.list}
                        </div>
                      )
                    ) : (
                      <div className="mt-1 text-xs">
                        {option?.reason === "sold_out" ? "Sold out" : "Contact"}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {canBuy || !checkoutEnabled ? (
              <div className="mt-4 space-y-1">
                <input
                  required
                  name="fullName"
                  autoComplete="name"
                  placeholder="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={field}
                />
                <input
                  required
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={field}
                />
                <PhoneField
                  disabled={pending}
                  fieldClassName={field}
                  value={phone}
                  onChange={setPhone}
                />
                <div className="flex items-end justify-between gap-4 border-b border-input py-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Guests
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">How many people</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={pending || guestCount <= 1}
                      onClick={() => changeGuests(guestCount - 1)}
                      className="flex h-9 w-9 items-center justify-center border border-input text-lg disabled:opacity-40"
                      aria-label="Fewer guests"
                    >
                      −
                    </button>
                    <input
                      required
                      type="number"
                      name="guests"
                      min={1}
                      max={maxGuests}
                      value={guests}
                      onChange={(e) => {
                        const typed = Number(e.target.value);
                        if (stockLimit !== null && Number.isFinite(typed) && typed > stockLimit) {
                          setGuests(String(stockLimit));
                          setLimitHit(true);
                          return;
                        }
                        setLimitHit(false);
                        setGuests(e.target.value);
                      }}
                      className="w-14 bg-transparent text-center text-lg outline-none"
                    />
                    <button
                      type="button"
                      disabled={
                        pending || guestCount >= 200 || (limitHit && guestCount >= maxGuests)
                      }
                      onClick={() => changeGuests(guestCount + 1)}
                      className="flex h-9 w-9 items-center justify-center border border-input text-lg disabled:opacity-40"
                      aria-label="More guests"
                    >
                      +
                    </button>
                  </div>
                </div>
                {limitHit && stockLimit !== null ? (
                  <div
                    className="mt-3 border border-primary/60 bg-primary/10 p-3 text-sm"
                    role="status"
                  >
                    <p>
                      We only have {stockLimit} seat{stockLimit === 1 ? "" : "s"} available to book
                      online for {dayLabelFor(pkg.slug, day)}. Need more? Contact us and we'll do
                      our best to arrange it.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
                        {CONTACT_EMAIL}
                      </a>
                      <a
                        href={CONTACT_WHATSAPP_HREF}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4"
                      >
                        WhatsApp {CONTACT_WHATSAPP_LABEL}
                      </a>
                    </div>
                  </div>
                ) : null}
                {canBuy ? (
                  <div className="pt-2">
                    {promo?.applied ? (
                      <div className="flex items-start justify-between gap-4 border border-primary/60 bg-primary/10 p-3">
                        <div>
                          <div className="font-display text-lg leading-none">{promo.code}</div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {presentmentPromoLabel(promo.label)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={clearPromo}
                          className="text-sm underline underline-offset-4"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-end gap-3">
                          <input
                            name="promoCode"
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="Discount code"
                            value={promoInput}
                            disabled={pending}
                            onChange={(e) => {
                              setPromoInput(e.target.value);
                              if (promoError) setPromoError(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                applyTypedPromo();
                              }
                            }}
                            className={field}
                          />
                          <button
                            type="button"
                            disabled={pending || !promoInput.trim()}
                            onClick={applyTypedPromo}
                            className="shrink-0 border border-input px-4 py-3 text-xs uppercase tracking-[0.16em] disabled:opacity-40"
                          >
                            Apply
                          </button>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">One code per booking.</p>
                      </div>
                    )}
                    {promoError ? <p className="mt-2 text-sm text-primary">{promoError}</p> : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {canBuy && total ? (
              <div className="mt-6 border border-border p-4">
                <div className="flex items-start justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">
                    {guestCount} guest{guestCount === 1 ? "" : "s"} · {dayLabelFor(pkg.slug, day)}
                  </span>
                  <span className="text-right">
                    {promo?.applied && listUnitPrice && listUnitPrice !== unitPrice ? (
                      <span className="mr-2 text-muted-foreground line-through">
                        {formatPresentment(listUnitPrice, displayCurrency)}
                      </span>
                    ) : null}
                    {paidLabel ?? formatPresentment(unitPrice || 0, displayCurrency)} each
                  </span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-4 border-t border-border pt-3">
                  <span className="eyebrow text-muted-foreground">Total to pay</span>
                  <span className="text-right">
                    {promo?.applied && listTotal && listTotal !== total ? (
                      <span className="mr-2 text-lg text-muted-foreground line-through">
                        {formatPresentment(listTotal, displayCurrency)}
                      </span>
                    ) : null}
                    <span className="font-display text-3xl leading-none">
                      {totalLabel ?? formatPresentment(total, displayCurrency)}
                    </span>
                  </span>
                </div>
              </div>
            ) : null}

            {error ? <p className="mt-4 text-sm text-primary">{error}</p> : null}

            {canBuy ? (
              <button
                disabled={pending || !total}
                className="chevron-btn mt-7 w-full bg-primary py-4 font-display text-lg font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {pending
                  ? "Opening checkout…"
                  : total
                    ? `Pay ${totalLabel ?? formatPresentment(total, displayCurrency)} securely`
                    : "Pay securely"}
              </button>
            ) : checkoutEnabled ? (
              <p className="mt-7 text-sm text-muted-foreground">
                {soldOut
                  ? WEBSITE_SOLD_OUT_MESSAGE
                  : "This package is arranged with a consultant. Email or WhatsApp us and we will confirm what is left."}
              </p>
            ) : (
              <button
                disabled={pending}
                className="chevron-btn mt-7 w-full bg-primary py-4 font-display text-lg font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {pending ? "Sending…" : "Request availability"}
              </button>
            )}

            <p className="mt-4 text-center text-xs text-muted-foreground">
              {canBuy ? "Secure card payment · Instant confirmation · " : "No obligation · "}
              <Link to={PATHS.privacy} className="underline-offset-2 hover:underline">
                Privacy
              </Link>
            </p>
          </form>
        )}
        <ContactUs />
      </div>
    </div>
  );
}
