import { createFileRoute } from "@tanstack/react-router";

import { GuideLayout } from "@/components/site/PageChrome";
import { breadcrumbJsonLd, pageHead } from "@/lib/seo";
import { BRAND, CONTACT_EMAIL, PATHS } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead({
      title: `Privacy | ${BRAND.legalName}`,
      description: `How ${BRAND.legalName} uses the name, email, phone and hospitality preferences you send when you register interest for Abu Dhabi Grand Prix 2027.`,
      path: PATHS.privacy,
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Abu Dhabi GP 2027", path: PATHS.home },
          { name: "Privacy", path: PATHS.privacy },
        ]),
      ],
    }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <GuideLayout
      eyebrow="Privacy"
      title="How we use your enquiry"
      lead={`When you register interest on this site, ${BRAND.legalName} uses the details you send to reply about Abu Dhabi Grand Prix 2027 tickets and hospitality. We do not take payment on the form.`}
      crumbs={[{ label: "Abu Dhabi 2027", to: "/" }, { label: "Privacy" }]}
    >
      <div className="max-w-2xl space-y-10 text-lg leading-relaxed text-muted-foreground">
        <section>
          <h2 className="display text-3xl text-foreground">What we collect</h2>
          <p className="mt-4">
            The interest form asks for your first and last name, email, phone number, the 2027 experiences you want,
            and optional guest count, company, preferred days and notes. If you arrived from an advert or Instagram we
            also store the campaign tags on the link (for example utm_source). We store the time of the request so a
            consultant can follow up.
          </p>
        </section>
        <section>
          <h2 className="display text-3xl text-foreground">Why we collect it</h2>
          <p className="mt-4">
            To tell you whether the package is available, send a written quote, and arrange tickets, hotels or transfers
            if you ask us to. Submitting the form is consent to be contacted about that enquiry and related official
            hospitality for this event. The optional marketing box is separate.
          </p>
        </section>
        <section>
          <h2 className="display text-3xl text-foreground">Where it goes</h2>
          <p className="mt-4">
            The enquiry is sent to our customer record system as an unassigned lead so the team knows it needs a reply.
            We send an internal email to our hospitality desk when a new registration arrives. We do not sell your
            details. We share them with fulfilment partners only when needed to deliver tickets, hotels or transport you
            have asked for.
          </p>
        </section>
        <section>
          <h2 className="display text-3xl text-foreground">Cookies and ads</h2>
          <p className="mt-4">
            This site uses the Meta Pixel (Facebook and Instagram) so we can see which hospitality pages an advert sent
            you to, and whether you then sent an enquiry. Google Analytics may also run when it is configured. These
            tools set cookies. They do not change what you see on the page. Meta’s policy is at{" "}
            <a
              href="https://www.facebook.com/privacy/policy/"
              className="text-foreground underline-offset-4 hover:underline"
            >
              facebook.com/privacy/policy
            </a>
            . Email us if you do not want your visit used for advertising measurement.
          </p>
        </section>
        <section>
          <h2 className="display text-3xl text-foreground">How to reach us</h2>
          <p className="mt-4">
            Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground underline-offset-4 hover:underline">
              {CONTACT_EMAIL}
            </a>{" "}
            to update or delete an enquiry, or to opt out of further marketing about this event.
          </p>
        </section>
      </div>
    </GuideLayout>
  );
}
