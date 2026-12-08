import { createFileRoute, Link } from "@tanstack/react-router";

import { GuideLayout } from "@/components/site/PageChrome";
import { EVENT, LANDING_PACKAGES, TIERS } from "@/lib/packages";
import { breadcrumbJsonLd, pageHead } from "@/lib/seo";
import { BRAND, PATHS, registerHref } from "@/lib/site";
import { interestIdForPackage } from "@/lib/interest";

export const Route = createFileRoute("/compare")({
  head: () =>
    pageHead({
      title: `Compare Abu Dhabi GP 2027 hospitality | ${BRAND.shortName}`,
      description: `Paddock Club vs Skybridge vs grandstands: compare ${EVENT.name} venues at ${EVENT.circuit} — view, days and who each package is for. Register your interest for 2027.`,
      path: PATHS.compare,
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Abu Dhabi GP 2027", path: PATHS.home },
          { name: "Compare", path: PATHS.compare },
        ]),
      ],
    }),
  component: ComparePage,
});

function ComparePage() {
  return (
    <GuideLayout
      eyebrow="Side by side"
      title="Compare Abu Dhabi GP 2027 hospitality"
      lead={`ZK Sports & Entertainment’s ${EVENT.name} venues differ by view, format and days. Paddock Club is official pit-lane hospitality. Skybridge is the only venue built over the track. Grandstands are seats. This table is the short version; each name opens the full page.`}
      crumbs={[{ label: "Abu Dhabi 2027", to: "/" }, { label: "Compare" }]}
    >
      <div className="overflow-x-auto overscroll-x-contain">
        <table className="w-full min-w-[720px] text-left text-sm md:min-w-[980px]">
          <caption className="sr-only">Comparison of Abu Dhabi Grand Prix 2027 packages</caption>
          <thead>
            <tr className="eyebrow text-muted-foreground">
              <th className="border-b border-border py-3 pr-4 font-normal">Package</th>
              <th className="border-b border-border py-3 pr-4 font-normal">Tier</th>
              <th className="border-b border-border py-3 pr-4 font-normal">View</th>
              <th className="border-b border-border py-3 pr-4 font-normal">Days</th>
              <th className="border-b border-border py-3 pr-4 font-normal">Best for</th>
              <th className="border-b border-border py-3 font-normal">Host</th>
            </tr>
          </thead>
          <tbody>
            {LANDING_PACKAGES.map((pkg) => (
              <tr key={pkg.slug} className="align-top">
                <td className="border-b border-border py-4 pr-4">
                  <Link to="/packages/$slug" params={{ slug: pkg.slug }} className="font-display text-lg font-bold uppercase hover:text-primary">
                    {pkg.name}
                  </Link>
                </td>
                <td className="border-b border-border py-4 pr-4 text-muted-foreground">{TIERS[pkg.tier].label}</td>
                <td className="border-b border-border py-4 pr-4">{pkg.where}</td>
                <td className="border-b border-border py-4 pr-4 text-muted-foreground">{pkg.daysLabel}</td>
                <td className="border-b border-border py-4 pr-4">{pkg.bestFor}</td>
                <td className="border-b border-border py-4">{pkg.hosted ? "ZK Sports" : "Official"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <a
        href={registerHref(interestIdForPackage("skybridge-terrace"))}
        className="chevron-btn mt-10 inline-block bg-primary px-7 py-4 pr-10 font-display text-lg font-bold uppercase tracking-wider text-primary-foreground"
      >
        Register interest
      </a>
      <div className="mt-16 grid gap-10 md:grid-cols-3">
        <div>
          <h2 className="display text-3xl">Paddock Club vs Skybridge</h2>
          <p className="mt-4 text-muted-foreground">
            Choose Paddock Club for the pit lane, the walk and official Formula 1 hospitality. Choose Skybridge if you want cars passing under a glass lounge at Turns 11–14 — a ZK-hosted room the Club does not offer.
          </p>
        </div>
        <div>
          <h2 className="display text-3xl">Marsa Box vs Velocity</h2>
          <p className="mt-4 text-muted-foreground">
            Both look at Turns 8–11 and both are hosted by ZK. Marsa Box is the covered lounge above the F2 garages. Velocity is the open terrace with champagne. Both can be booked by the day.
          </p>
        </div>
        <div>
          <h2 className="display text-3xl">Seat or lounge</h2>
          <p className="mt-4 text-muted-foreground">
            West, North and South Grandstands are seats with concerts and Fanzone. Signature lounges add dining and a hosted room. Read the{" "}
            <Link to={PATHS.seats} className="text-foreground underline-offset-4 hover:underline">
              seating guide
            </Link>
            .
          </p>
        </div>
      </div>
    </GuideLayout>
  );
}
