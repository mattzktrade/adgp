import { useMemo, useState } from "react";

import { ContactUs } from "@/components/site/ContactUs";
import { PhoneField } from "@/components/site/PhoneField";
import { trackGenerateLead } from "@/lib/analytics";
import {
  DAY_PREFERENCES,
  GRANDSTAND_CHOICES,
  INTEREST_OPTIONS,
  PADDOCK_VARIANTS,
  type DayPreferenceId,
  type GrandstandChoiceId,
  type InterestId,
  type PaddockVariantId,
} from "@/lib/interest";
import { PATHS } from "@/lib/site";
import { submitInterestRegistration } from "@/lib/submit-enquiry";

const field =
  "w-full border-b border-input bg-transparent py-3 text-base outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary";

function utmFromWindow() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const pick = (key: string) => params.get(key)?.trim() || undefined;
  return {
    utm_source: pick("utm_source"),
    utm_medium: pick("utm_medium"),
    utm_campaign: pick("utm_campaign"),
    utm_content: pick("utm_content"),
    fbclid: pick("fbclid"),
  };
}

export function ProductPickers({
  selected,
  onToggle,
}: {
  selected: InterestId[];
  onToggle: (id: InterestId) => void;
}) {
  return (
    <div className="grid items-stretch gap-3 sm:grid-cols-2">
      {INTEREST_OPTIONS.map((option) => {
        const on = selected.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onToggle(option.id)}
            aria-pressed={on}
            className={`flex h-full flex-col border bg-background text-left transition-colors ${
              on ? "border-primary" : "border-border hover:border-foreground/35"
            }`}
          >
            <div className="relative aspect-[16/10] shrink-0 overflow-hidden">
              <img src={option.image} alt="" className="h-full w-full object-cover" />
              <div className="veil-card absolute inset-0" />
              <div className="absolute left-0 top-0 bg-primary px-2.5 py-1.5 font-mono text-xs text-primary-foreground">
                {option.number}
              </div>
              {on ? (
                <div className="absolute right-0 top-0 bg-primary px-3 py-1.5 font-display text-sm font-bold uppercase tracking-wider text-primary-foreground">
                  Selected
                </div>
              ) : null}
            </div>
            <div className="flex flex-1 flex-col p-4 md:p-5">
              <div className="display min-h-[1.8em] text-[clamp(1.65rem,3vw,2.15rem)] leading-[0.9]">{option.name}</div>
              <div className="eyebrow mt-2 min-h-[1.15em] truncate text-sand">{option.headline}</div>
              <p className="mt-3 line-clamp-2 min-h-[2.5em] text-sm leading-snug text-muted-foreground">{option.sub}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function InterestForm({
  selected,
  onToggle,
  paddockVariant,
  onPaddockVariant,
  grandstandChoice,
  onGrandstandChoice,
}: {
  selected: InterestId[];
  onToggle: (id: InterestId) => void;
  paddockVariant: PaddockVariantId | "";
  onPaddockVariant: (id: PaddockVariantId | "") => void;
  grandstandChoice: GrandstandChoiceId | "";
  onGrandstandChoice: (id: GrandstandChoiceId | "") => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [guests, setGuests] = useState("2");
  const [company, setCompany] = useState("");
  const [days, setDays] = useState<DayPreferenceId[]>([]);
  const [notes, setNotes] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const guestCount = Number(guests);
  const showPaddock = selected.includes("paddock-club");
  const showGrandstand = selected.includes("grandstand");

  const daySet = useMemo(() => new Set(days), [days]);
  const toggleDay = (id: DayPreferenceId) => {
    setDays((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  if (sent) {
    return (
      <div className="border border-border bg-card">
        <div className="kerb h-1 w-full" />
        <div className="p-6 md:p-8">
          <div className="eyebrow text-muted-foreground">You're on the list</div>
          <div className="display mt-4 text-[clamp(2rem,4vw,3.25rem)]">Interest registered.</div>
          <p className="mt-4 text-muted-foreground">
            A consultant will reply within one working day with what we can hold for 2027. Keep an eye on the inbox you
            used on the form.
          </p>
          <div className="mt-6">
            <ContactUs />
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      className="border border-border bg-card"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        if (selected.length === 0) {
          setError("Choose at least one experience.");
          return;
        }
        if (!phone) {
          setError("Enter a phone number with the country code.");
          return;
        }
        if (!privacyAccepted) {
          setError("Please confirm you have read the privacy notice.");
          return;
        }
        const parsedGuests = Number.isInteger(guestCount) && guestCount > 0 ? guestCount : undefined;
        setPending(true);
        try {
          const result = await submitInterestRegistration({
            data: {
              firstName,
              lastName,
              email,
              phone,
              interests: selected,
              guests: parsedGuests,
              company: company.trim() || undefined,
              days: days.length ? days : undefined,
              notes: notes.trim() || undefined,
              paddockVariant: showPaddock && paddockVariant ? paddockVariant : undefined,
              grandstandChoice: showGrandstand && grandstandChoice ? grandstandChoice : undefined,
              marketingOptIn,
              privacyAccepted: true as const,
              utm: utmFromWindow(),
              landingUrl: typeof window !== "undefined" ? window.location.href.slice(0, 500) : undefined,
            },
          });
          if (!result.ok) {
            setError(result.message);
            return;
          }
          trackGenerateLead({
            packageName: selected.join(", "),
            day: days.join(", ") || "not-sure",
            guests: parsedGuests || 1,
            interestYear: 2027,
          });
          setSent(true);
        } catch {
          setError("We couldn't send that just now. Please try again in a moment.");
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="kerb h-1 w-full" />
      <div className="p-6 md:p-8">
        <div className="eyebrow text-muted-foreground">Abu Dhabi GP 2027</div>
        <h2 className="display mt-3 text-[clamp(2rem,4vw,3.25rem)]">Register your interest</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Name, phone, email, and what you want. We reply within one working day. Nothing is charged on this form.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="eyebrow text-muted-foreground">First name</span>
            <input
              required
              name="firstName"
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={pending}
              className={field}
            />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground">Last name</span>
            <input
              required
              name="lastName"
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={pending}
              className={field}
            />
          </label>
        </div>
        <label className="mt-4 block">
          <span className="eyebrow text-muted-foreground">Email</span>
          <input
            required
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={pending}
            className={field}
          />
        </label>
        <div className="mt-4">
          <PhoneField disabled={pending} fieldClassName={field} value={phone} onChange={setPhone} />
        </div>

        <div className="mt-6">
          <div className="eyebrow text-muted-foreground">What you want</div>
          <p className="mt-1 text-xs text-muted-foreground">Tap the photos, or the list here. At least one.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((option) => {
              const on = selected.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={pending}
                  aria-pressed={on}
                  onClick={() => onToggle(option.id)}
                  className={`border px-3 py-2 font-display text-sm font-bold uppercase tracking-wide ${
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {option.number} {option.name}
                </button>
              );
            })}
          </div>
        </div>

        {showPaddock ? (
          <div className="mt-5">
            <div className="eyebrow text-muted-foreground">Paddock Club type</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {PADDOCK_VARIANTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={pending}
                  onClick={() => onPaddockVariant(paddockVariant === option.id ? "" : option.id)}
                  className={`border px-3 py-2 text-sm ${
                    paddockVariant === option.id ? "border-primary text-foreground" : "border-border text-muted-foreground"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {showGrandstand ? (
          <div className="mt-5">
            <div className="eyebrow text-muted-foreground">Which grandstand</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {GRANDSTAND_CHOICES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={pending}
                  onClick={() => onGrandstandChoice(grandstandChoice === option.id ? "" : option.id)}
                  className={`border px-3 py-2 text-sm ${
                    grandstandChoice === option.id ? "border-primary text-foreground" : "border-border text-muted-foreground"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex items-end justify-between gap-4 border-b border-input py-3">
          <div>
            <div className="eyebrow text-muted-foreground">Guests</div>
            <div className="mt-1 text-sm text-muted-foreground">Rough number is fine</div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={pending || guestCount <= 1}
              onClick={() => setGuests(String(Math.max(1, guestCount - 1)))}
              className="flex h-9 w-9 items-center justify-center border border-input text-lg disabled:opacity-40"
              aria-label="Fewer guests"
            >
              −
            </button>
            <input
              type="number"
              name="guests"
              min={1}
              max={200}
              value={guests}
              disabled={pending}
              onChange={(e) => setGuests(e.target.value)}
              className="w-12 bg-transparent text-center font-display text-xl outline-none"
            />
            <button
              type="button"
              disabled={pending || guestCount >= 200}
              onClick={() => setGuests(String(Math.min(200, (Number.isFinite(guestCount) ? guestCount : 1) + 1)))}
              className="flex h-9 w-9 items-center justify-center border border-input text-lg disabled:opacity-40"
              aria-label="More guests"
            >
              +
            </button>
          </div>
        </div>

        <button
          type="button"
          className="mt-5 eyebrow text-muted-foreground hover:text-foreground"
          onClick={() => setDetailsOpen((open) => !open)}
        >
          {detailsOpen ? "Hide extra details" : "Add company, days or notes"}
        </button>

        {detailsOpen ? (
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="eyebrow text-muted-foreground">Company</span>
              <input
                name="company"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                disabled={pending}
                className={field}
              />
            </label>
            <div>
              <div className="eyebrow text-muted-foreground">Preferred days</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {DAY_PREFERENCES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={pending}
                    onClick={() => toggleDay(option.id)}
                    className={`border px-3 py-2 text-sm ${
                      daySet.has(option.id) ? "border-primary text-foreground" : "border-border text-muted-foreground"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="eyebrow text-muted-foreground">Notes</span>
              <textarea
                name="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={pending}
                className={`${field} min-h-[5.5rem] resize-y`}
              />
            </label>
          </div>
        ) : null}

        <label className="mt-6 flex items-start gap-3 text-sm text-muted-foreground">
          <input
            required
            type="checkbox"
            checked={privacyAccepted}
            onChange={(e) => setPrivacyAccepted(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--primary)]"
          />
          <span>
            I have read the{" "}
            <a href={PATHS.privacy} className="text-foreground underline-offset-4 hover:underline">
              privacy notice
            </a>
            . ZK Sports will use these details to contact me about 2027 hospitality and tickets.
          </span>
        </label>
        <label className="mt-3 flex items-start gap-3 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--primary)]"
          />
          <span>Send me ZK hospitality notes for this event (optional).</span>
        </label>

        {error ? <p className="mt-4 text-sm text-primary">{error}</p> : null}

        <button
          type="submit"
          disabled={pending}
          className="chevron-btn mt-7 w-full bg-primary py-4 font-display text-lg font-bold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Sending…" : "Register interest"}
        </button>
      </div>
    </form>
  );
}
