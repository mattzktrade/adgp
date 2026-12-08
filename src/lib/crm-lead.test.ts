import { describe, expect, it } from "vitest";

import {
  buildAvailabilityLead,
  buildInterestLead,
  catalogPackageName,
  INTEREST_CAMPAIGN_NAME,
  INTEREST_EVENT_NAME,
} from "@/lib/crm-lead";

const base = {
  fullName: "Jane Smith",
  email: "Jane@Example.com",
  phone: "+971500000000",
  guests: 4,
  leadId: "adgp-test",
  createdAt: "2026-10-20T12:00:00.000Z",
};

describe("availability lead payload", () => {
  it("uses the CRM package title for the day they chose", () => {
    expect(catalogPackageName("skybridge-terrace", "Friday", "Skybridge Terrace")).toBe("Friday Skybridge Terrace");
    expect(catalogPackageName("marina-views-brunch", "3-day weekend", "Marina Views Brunch")).toBe(
      "3 Day Marina Views Brunch",
    );
    expect(catalogPackageName("marsa-box", "Saturday", "Marsa Box")).toBe("Saturday Marsa Box by ZK");
    expect(catalogPackageName("south-grandstand", "3-day weekend", "South Grandstand")).toBe(
      "3 Day South Grandstand Tickets",
    );
    expect(catalogPackageName("paddock-club", "3-day weekend", "F1® Paddock Club™")).toBe("3 Day Paddock Club");
  });

  it("sends name, email, phone, guests, package and assigns Sam", () => {
    const lead = buildAvailabilityLead({
      ...base,
      slug: "marina-views-brunch",
      day: "3-day weekend",
    });
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;
    expect(lead.body.ownerEmail).toBe("samantha@zk-sports.com");
    expect(lead.body.origin).toBe("website");
    expect(lead.body.contact).toEqual({
      fullName: "Jane Smith",
      email: "jane@example.com",
      phone: "+971500000000",
    });
    expect(lead.body.interest).toEqual({
      package: "3 Day Marina Views Brunch",
      quantity: 4,
      event: "Abu Dhabi Grand Prix 2026",
    });
    expect(lead.body.answers).toEqual([
      { question: "Days", answer: "3-day weekend" },
      { question: "Number of guests", answer: "4" },
    ]);
  });

  it("rejects a single day on a weekend-only package", () => {
    const lead = buildAvailabilityLead({
      ...base,
      slug: "marina-views-brunch",
      day: "Friday",
    });
    expect(lead.ok).toBe(false);
  });

  it("accepts Friday for Skybridge", () => {
    const lead = buildAvailabilityLead({
      ...base,
      slug: "skybridge-terrace",
      day: "Friday",
    });
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;
    expect(lead.body.interest.package).toBe("Friday Skybridge Terrace");
  });
});

describe("2027 interest lead payload", () => {
  const interestBase = {
    firstName: "Jane",
    lastName: "Smith",
    email: "Jane@Example.com",
    phone: "+971500000000",
    interests: ["skybridge-terrace", "paddock-club"],
    guests: 6,
    company: "Acme",
    days: ["weekend", "sunday"],
    notes: "Need a table together",
    paddockVariant: "house-44",
    marketingOptIn: false,
    utm: { utm_source: "ig", utm_medium: "social", utm_content: "link_in_bio" },
    landingUrl: "https://abudhabi.zk-sports.com/?utm_source=ig#register",
    leadId: "adgp-interest-test",
    createdAt: "2026-12-08T12:00:00.000Z",
  };

  it("omits owner, uses 2027 campaign and stores custom answers", () => {
    const lead = buildInterestLead(interestBase);
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;
    expect("ownerEmail" in lead.body).toBe(false);
    expect(lead.body.campaign).toEqual({
      name: INTEREST_CAMPAIGN_NAME,
      formName: "Register interest",
    });
    expect(lead.body.contact.fullName).toBe("Jane Smith");
    expect(lead.body.contact.email).toBe("jane@example.com");
    expect(lead.body.interest).toEqual({
      package: "Skybridge Terrace, Paddock Club",
      quantity: 6,
      event: INTEREST_EVENT_NAME,
    });
    expect(lead.body.consent.marketingOptIn).toBe(false);
    expect(lead.body.answers).toEqual(
      expect.arrayContaining([
        { question: "Interests", answer: "Skybridge Terrace, Paddock Club" },
        { question: "Number of guests", answer: "6" },
        { question: "Preferred days", answer: "Full weekend, Sunday" },
        { question: "Company", answer: "Acme" },
        { question: "Paddock Club type", answer: "House 44" },
        { question: "Notes", answer: "Need a table together" },
        { question: "utm_source", answer: "ig" },
        { question: "utm_medium", answer: "social" },
        { question: "utm_content", answer: "link_in_bio" },
      ]),
    );
  });

  it("rejects an empty interest list", () => {
    const lead = buildInterestLead({ ...interestBase, interests: [] });
    expect(lead.ok).toBe(false);
  });

  it("defaults guests to 1 when omitted", () => {
    const { guests: _guests, ...withoutGuests } = interestBase;
    const lead = buildInterestLead(withoutGuests);
    expect(lead.ok).toBe(true);
    if (!lead.ok) return;
    expect(lead.body.interest.quantity).toBe(1);
  });
});
