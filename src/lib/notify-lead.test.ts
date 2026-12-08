import { describe, expect, it } from "vitest";

import { INTEREST_CAMPAIGN_NAME, INTEREST_EVENT_NAME, type InterestLeadBody } from "@/lib/crm-lead";
import { interestNotifyText } from "@/lib/notify-lead";

describe("interest notify email", () => {
  it("lists the guest and products in plain text", () => {
    const body: InterestLeadBody = {
      leadId: "adgp-1",
      createdAt: "2026-12-08T12:00:00.000Z",
      origin: "website",
      campaign: { name: INTEREST_CAMPAIGN_NAME, formName: "Register interest" },
      contact: { fullName: "Jane Smith", email: "jane@example.com", phone: "+971500000000" },
      interest: { package: "Skybridge Terrace", quantity: 2, event: INTEREST_EVENT_NAME },
      answers: [{ question: "Notes", answer: "Window table" }],
      consent: { marketingOptIn: true },
    };
    const text = interestNotifyText(body);
    expect(text).toContain("unassigned");
    expect(text).toContain("Jane Smith");
    expect(text).toContain("Skybridge Terrace");
    expect(text).toContain("Window table");
  });
});
