import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { InterestForm, ProductPickers } from "@/components/site/InterestForm";
import { CredentialBadges } from "@/components/site/CredentialBadges";
import { CircuitMap } from "@/components/site/CircuitMap";
import { FaqList } from "@/components/site/FaqList";
import { Eyebrow, Footer, Nav, Reveal } from "@/components/site/parts";
import { LANDING_FAQS } from "@/lib/content";
import {
  grandstandChoiceForPackage,
  parseInterestIds,
  type GrandstandChoiceId,
  type InterestId,
  type PaddockVariantId,
} from "@/lib/interest";
import { EVENT, LANDING_PACKAGES, TIERS, type Pkg } from "@/lib/packages";
import { breadcrumbJsonLd, eventJsonLd, faqJsonLd, pageHead } from "@/lib/seo";
import { BRAND, PATHS } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title: "Abu Dhabi GP 2027 hospitality and tickets — register your interest | ZK Sports",
      description:
        "Register your interest for official Abu Dhabi GP 2027 hospitality at Yas Marina, 9–12 December. First F1 Sprint, Skybridge Terrace, Marsa Box, Velocity Terrace, Paddock Club and grandstands from an authorised onseller.",
      path: PATHS.home,
      jsonLd: [
        eventJsonLd(),
        faqJsonLd(LANDING_FAQS),
        breadcrumbJsonLd([{ name: "Abu Dhabi GP 2027", path: PATHS.home }]),
      ],
    }),
  component: Index,
});

const HERO_MOBILE = {
  src: "/films/velocity-hero-loop.mp4",
  poster: "/films/velocity-hero-poster.jpg",
  start: 0,
} as const;
const HERO_DESKTOP = {
  src: "/films/skybridge-hero.mp4",
  poster: "/films/skybridge-hero-poster.jpg",
  start: 6,
} as const;
const CREDENTIALS_STILL = encodeURI("/west grandstand/ADGP_Web_West_Grandstand_1920x694px_V2.jpg");

const STORY = [
  {
    title: "F1 Sprint + season finale",
    copy: "First Abu Dhabi Sprint. Lights out on Sunday.",
    image: encodeURI("/west grandstand/ADGP_Web_West_Grandstand_1920x694px_V2.jpg"),
  },
  {
    title: "ZK signature lounges",
    copy: "Skybridge, Marsa Box and Velocity Terrace.",
    image: "/gallery/skybridge-181.jpg",
  },
  {
    title: "Paddock Club, any type",
    copy: "Pit-lane hospitality. Team, Legend, House 44.",
    image: "/gallery/paddock-race.jpg",
  },
  {
    title: "Grandstand seats",
    copy: "North, South or West.",
    image: encodeURI("/south grandstand/ADGP_Web_South_1920x694px_V2.jpg"),
  },
  {
    title: "Listed onseller",
    copy: "Authorised distributor. Official onseller.",
    image: "/gallery/paddock-garage.jpg",
  },
] as const;

const TICKER_VENUES = [
  "Velocity Terrace",
  "Skybridge Terrace",
  "Marsa Box",
  "Paddock Club",
  "North Grandstand",
  "South Grandstand",
  "West Grandstand",
] as const;

function Index() {
  const [selected, setSelected] = useState<InterestId[]>([]);
  const [paddockVariant, setPaddockVariant] = useState<PaddockVariantId | "">("");
  const [grandstandChoice, setGrandstandChoice] = useState<GrandstandChoiceId | "">("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = parseInterestIds(params.get("interest") || undefined);
    if (fromUrl.length) setSelected(fromUrl);
    const stand = params.get("interest") ? grandstandChoiceForPackage(params.get("interest")!) : undefined;
    if (stand) setGrandstandChoice(stand);
  }, []);

  const toggle = (id: InterestId) => {
    setSelected((current) => {
      const selecting = !current.includes(id);
      if (selecting && window.matchMedia("(max-width: 1023px)").matches) {
        queueMicrotask(() =>
          document.getElementById("interest-form")?.scrollIntoView({ behavior: "smooth", block: "start" }),
        );
      }
      return selecting ? [...current, id] : current.filter((item) => item !== id);
    });
  };

  return (
    <div className="relative min-h-svh">
      <Nav />
      <Hero />
      <Ticker />
      <StoryStrip />
      <RegisterSection
        selected={selected}
        onToggle={toggle}
        paddockVariant={paddockVariant}
        onPaddockVariant={setPaddockVariant}
        grandstandChoice={grandstandChoice}
        onGrandstandChoice={setGrandstandChoice}
      />
      <CircuitExplorer />
      <Credentials />
      <LandingFaq />
      <Footer />
    </div>
  );
}

function HeroFilm({ src, poster, start }: { src: string; poster: string; start: number }) {
  const [ready, setReady] = useState(false);
  const cue = (el: HTMLVideoElement) => {
    if (start > 0 && el.currentTime < start) el.currentTime = start;
  };

  return (
    <video
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      onLoadedMetadata={(event) => {
        if (start > 0) event.currentTarget.currentTime = start;
      }}
      onCanPlay={() => setReady(true)}
      onTimeUpdate={(event) => cue(event.currentTarget)}
    />
  );
}

function Hero() {
  const [time, setTime] = useState("");
  const [film, setFilm] = useState<typeof HERO_MOBILE | typeof HERO_DESKTOP | null>(null);
  useEffect(() => {
    const t = () =>
      setTime(
        new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date()),
      );
    t();
    const i = setInterval(t, 1000);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia("(max-width: 1023px)");
    const sync = () => {
      if (reduce.matches) {
        setFilm(null);
        return;
      }
      setFilm(compact.matches ? HERO_MOBILE : HERO_DESKTOP);
    };
    sync();
    reduce.addEventListener("change", sync);
    compact.addEventListener("change", sync);
    return () => {
      reduce.removeEventListener("change", sync);
      compact.removeEventListener("change", sync);
    };
  }, []);

  const poster = film?.poster ?? HERO_MOBILE.poster;

  return (
    <section className="grain relative isolate min-h-svh md:min-h-[calc(100svh-3.25rem)] lg:min-h-svh">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img src={poster} alt={BRAND.defaultOgAlt} className="absolute inset-0 h-full w-full object-cover" />
        {film ? <HeroFilm key={film.src} src={film.src} poster={film.poster} start={film.start} /> : null}
        <div className="veil absolute inset-0" />
        <div className="veil-side absolute inset-0 hidden lg:block" />
      </div>

      <div className="hero-clock pointer-events-none absolute inset-x-5 top-[calc(var(--nav-h)+0.75rem)] hidden justify-end font-mono text-[11px] text-muted-foreground lg:inset-x-10">
        <span>
          YAS ISLAND <span className="text-foreground">{time || "--:--:--"}</span> GST
        </span>
      </div>

      <div className="relative z-10 mx-auto flex min-h-svh w-full min-w-0 max-w-[1600px] flex-col items-center justify-end px-5 pb-10 pt-[calc(var(--nav-h)+1rem)] text-center md:min-h-[calc(100svh-3.25rem)] lg:min-h-svh lg:items-start lg:px-10 lg:pb-24 lg:text-left">
        <Eyebrow className="animate-rise max-w-full text-[0.72rem] tracking-[0.16em] lg:hidden">
          First F1 Sprint · 9–12 Dec
        </Eyebrow>
        <Eyebrow className="animate-rise hidden max-w-full lg:flex">
          Formula 1® · First Abu Dhabi Sprint · Season finale
        </Eyebrow>
        <h1 className="display mt-4 text-[3.15rem] leading-[0.88] tracking-[0.02em] sm:text-[3.55rem] md:mt-5 md:text-[3.85rem] lg:mt-6 lg:text-[clamp(3.25rem,7vw,7.75rem)] lg:leading-[0.86] lg:tracking-normal">
          <span className="block animate-wipe lg:hidden">Abu Dhabi GP</span>
          <span className="hidden animate-wipe lg:block">Abu Dhabi</span>
          <span className="hidden animate-wipe lg:block [animation-delay:150ms]">Grand Prix</span>
          <span className="block animate-wipe text-sand [animation-delay:180ms] lg:[animation-delay:300ms]">2027</span>
        </h1>
        <p className="mt-5 max-w-[22.5rem] animate-rise text-[0.95rem] leading-[1.55] text-pretty text-foreground/90 [animation-delay:280ms] sm:max-w-[26rem] sm:text-[1.05rem] lg:hidden">
          Register your interest here for exclusive access to Paddock Club, hospitality lounges, grandstands and more.
        </p>
        <div className="mt-8 hidden max-w-xl animate-rise [animation-delay:400ms] lg:block">
          <p className="text-lg leading-relaxed text-foreground/85">
            {EVENT.fanWeekend} at {EVENT.circuit}. Register your interest for Velocity Terrace, Skybridge Terrace, Marsa
            Box, Paddock Club, grandstands and other official hospitality. {BRAND.legalName} is a listed onseller — we
            reply within {BRAND.responseTime}.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">{BRAND.credentials}</p>
        </div>
        <div className="mt-7 flex w-full max-w-[22.5rem] flex-col items-center animate-rise [animation-delay:360ms] sm:max-w-[24rem] lg:mt-7 lg:max-w-none lg:flex-row lg:flex-wrap lg:items-stretch lg:[animation-delay:450ms]">
          <a
            href="#register"
            className="chevron-btn w-full bg-primary px-6 py-4 text-center font-display text-lg font-bold uppercase tracking-wide text-primary-foreground transition-opacity [word-spacing:0.16em] hover:opacity-90 lg:w-auto lg:px-7 lg:text-left lg:tracking-wider"
          >
            Register interest
          </a>
          <a
            href="#venues"
            className="ml-0 mt-0 hidden border border-foreground/30 px-7 py-4 text-center font-display text-lg font-bold uppercase tracking-wider backdrop-blur-sm transition-colors [word-spacing:0.16em] hover:border-foreground lg:ml-3 lg:inline-flex lg:w-auto lg:items-center lg:text-left"
          >
            See the venues
          </a>
        </div>
      </div>
    </section>
  );
}

function TickerTrack({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {Array.from({ length: 3 }, (_, copy) =>
        TICKER_VENUES.map((name) => (
          <span
            key={`${copy}-${name}`}
            className="flex items-center font-display text-xl font-bold uppercase tracking-wider"
          >
            <span className="px-6">{name}</span>
            <span className="text-primary-foreground/55">/</span>
          </span>
        )),
      )}
    </div>
  );
}

function Ticker() {
  return (
    <div className="relative hidden overflow-hidden border-y border-border bg-primary py-3 text-primary-foreground md:block lg:hidden">
      <div className="flex w-max animate-marquee whitespace-nowrap [animation-duration:56s]">
        <TickerTrack />
        <TickerTrack hidden />
      </div>
    </div>
  );
}

function StoryStrip() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const count = STORY.length;
    let index = 0;
    let pausedUntil = 0;
    let visible = false;
    let resetTimer = 0;
    const desktop = window.matchMedia("(min-width: 1024px)");

    const gap = () => {
      const styles = getComputedStyle(root);
      return Number.parseFloat(styles.gap) || 0;
    };
    const stepWidth = () => {
      const card = root.children[0] as HTMLElement | undefined;
      return card ? card.offsetWidth + gap() : 0;
    };
    const overflowing = () => root.scrollWidth > root.clientWidth + 12;
    const pause = (ms = 6000) => {
      pausedUntil = Date.now() + ms;
    };

    const advance = () => {
      if (desktop.matches || document.hidden || Date.now() < pausedUntil || !visible || !overflowing()) return;
      const step = stepWidth();
      if (!step) return;
      index += 1;
      root.scrollTo({ left: index * step, behavior: "smooth" });
      if (index >= count) {
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          index = 0;
          root.scrollTo({ left: 0, behavior: "auto" });
        }, 900);
      }
    };
    const pinDesktop = () => {
      if (!desktop.matches) return;
      index = 0;
      root.scrollTo({ left: 0, behavior: "auto" });
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.3 },
    );
    io.observe(root);

    const onInteract = () => pause();
    root.addEventListener("pointerdown", onInteract);
    root.addEventListener("wheel", onInteract, { passive: true });
    desktop.addEventListener("change", pinDesktop);
    pinDesktop();

    const timer = window.setInterval(advance, 3000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(resetTimer);
      io.disconnect();
      root.removeEventListener("pointerdown", onInteract);
      root.removeEventListener("wheel", onInteract);
      desktop.removeEventListener("change", pinDesktop);
    };
  }, []);

  return (
    <section className="border-b border-border bg-asphalt py-8 md:py-10">
      <div
        ref={scrollerRef}
        className="no-scrollbar mx-auto flex max-w-[1600px] snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 md:gap-4 md:scroll-px-10 md:px-10"
      >
        {[0, 1].map((copy) =>
          STORY.map((beat) => (
            <article
              key={`${copy}-${beat.title}`}
              aria-hidden={copy === 1 || undefined}
              className={`relative w-[78vw] shrink-0 snap-start overflow-hidden border border-border sm:w-[46vw] lg:w-[18.5rem] ${copy === 1 ? "lg:hidden" : ""}`}
            >
              <div className="relative aspect-[5/6]">
                <img src={beat.image} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h2 className="font-display min-h-[2.2em] text-xl font-bold uppercase leading-[1.1] md:text-2xl">{beat.title}</h2>
                  <p className="mt-2 min-h-[2.75em] text-sm leading-snug text-muted-foreground">{beat.copy}</p>
                </div>
              </div>
            </article>
          )),
        )}
      </div>
    </section>
  );
}

function RegisterSection({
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
  return (
    <section id="register" className="scroll-mt-[calc(var(--nav-h)+0.75rem)] py-12 md:py-24">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <Reveal>
          <Eyebrow>Register</Eyebrow>
          <h2 className="display mt-5 text-[clamp(2.5rem,6vw,6rem)]">
            Tell us what <span className="text-sand">you want.</span>
          </h2>
          <p className="mt-5 max-w-xl text-muted-foreground">
            Tap a venue, then send the form. Unassigned in our CRM until a consultant picks it up — usually within{" "}
            {BRAND.responseTime}.
          </p>
        </Reveal>
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,28rem)] lg:gap-10">
          <div id="venues" className="scroll-mt-[calc(var(--nav-h)+0.75rem)]">
            <ProductPickers selected={selected} onToggle={onToggle} />
          </div>
          <div id="interest-form" className="scroll-mt-[calc(var(--nav-h)+0.75rem)] lg:sticky lg:top-28">
            <InterestForm
              selected={selected}
              onToggle={onToggle}
              paddockVariant={paddockVariant}
              onPaddockVariant={onPaddockVariant}
              grandstandChoice={grandstandChoice}
              onGrandstandChoice={onGrandstandChoice}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function CircuitExplorer() {
  const [sel, setSel] = useState<Pkg>(LANDING_PACKAGES[0]!);
  return (
    <section id="circuit" className="relative bg-asphalt py-12 md:py-32">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>The Circuit</Eyebrow>
            <h2 className="display mt-6 text-[clamp(2.5rem,6vw,6rem)]">
              One circuit. <br />
              Your <span className="text-primary">view.</span>
            </h2>
          </div>
          <p className="max-w-sm text-muted-foreground">
            Tap a marker for the view. More info opens the venue page.
          </p>
        </Reveal>

        <div className="relative mt-10 md:mt-12">
          <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 lg:flex-wrap">
            {LANDING_PACKAGES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSel(p)}
                className={`snap-start shrink-0 border px-4 py-2 font-mono text-xs uppercase transition-colors ${
                  sel.id === p.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.id} · {p.name}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-asphalt to-transparent lg:hidden" />
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr] md:mt-8">
          <div className="relative border border-border bg-background p-3 md:p-8">
            <div className="absolute left-4 top-4 eyebrow text-muted-foreground">YMC · 5.281 KM · CLOCKWISE</div>
            <CircuitMap active={sel.id} onSelect={setSel} packages={LANDING_PACKAGES} className="mt-6 w-full text-foreground" />
          </div>
          <div key={sel.id} className="relative flex flex-col overflow-hidden border border-border bg-background animate-rise [animation-duration:.6s]">
            <div className="relative aspect-[16/10] overflow-hidden">
              <img src={sel.image} alt={sel.name} className="h-full w-full object-cover" />
              <div className="veil-card absolute inset-0" />
              <div className="absolute bottom-4 left-5 font-mono text-sm text-primary">{TIERS[sel.tier].label}</div>
              <div className="absolute right-0 top-0 bg-primary px-3 py-2 font-mono text-sm text-primary-foreground">{sel.id}</div>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="display text-[clamp(2.25rem,4vw,3rem)]">{sel.name}</h3>
              <div className="eyebrow mt-2 text-sand">{sel.where}</div>
              <p className="mt-4 text-muted-foreground">{sel.sub}</p>
              <div className="mt-5 grid grid-cols-2 gap-px bg-border">
                {sel.stats.slice(0, 4).map((s) => (
                  <div key={s.k} className="bg-background p-3">
                    <div className="font-display text-xl font-bold uppercase">{s.k}</div>
                    <div className="text-xs text-muted-foreground">{s.v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/packages/$slug"
                  params={{ slug: sel.slug }}
                  className="chevron-btn bg-primary px-6 py-3 font-display text-lg font-bold uppercase tracking-wider text-primary-foreground"
                >
                  More info
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Credentials() {
  return (
    <section className="relative overflow-hidden">
      <img src={CREDENTIALS_STILL} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-background/80" />
      <div className="relative mx-auto grid max-w-[1600px] gap-12 px-5 py-24 md:grid-cols-2 md:px-10 md:py-36">
        <Reveal>
          <Eyebrow>Official access</Eyebrow>
          <h2 className="display mt-6 text-[clamp(2.5rem,6vw,6rem)]">
            Let's go <span className="text-primary">official.</span>
          </h2>
        </Reveal>
        <Reveal delay={120} className="self-end">
          <CredentialBadges />
          <p className="mt-6 text-muted-foreground">
            {BRAND.credentials} Register your interest here; 2027 allocation is quoted in writing, not sold from a public cart yet.
          </p>
          <Link
            to={PATHS.officialAccess}
            className="chevron-btn mt-8 inline-block bg-primary px-7 py-4 font-display text-lg font-bold uppercase tracking-wider text-primary-foreground"
          >
            How to verify us
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function LandingFaq() {
  return (
    <section className="border-t border-border py-12 md:py-28">
      <div className="mx-auto grid max-w-[1600px] gap-12 px-5 md:px-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <Eyebrow>Before you send it</Eyebrow>
          <h2 className="display mt-5 text-[clamp(2.5rem,6vw,6rem)]">
            Straight <span className="text-sand">answers.</span>
          </h2>
        </div>
        <FaqList faqs={LANDING_FAQS} />
      </div>
    </section>
  );
}
