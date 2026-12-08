import { CONTACT_EMAIL } from "@/lib/site";
import type { InterestLeadBody } from "@/lib/crm-lead";

function notifyRecipients(): string[] {
  const raw = process.env["LEAD_NOTIFY_TO"]?.trim() || CONTACT_EMAIL;
  return raw
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

function answerValue(body: InterestLeadBody, question: string): string {
  return body.answers.find((item) => item.question === question)?.answer || "—";
}

export function interestNotifyHtml(body: InterestLeadBody): string {
  const rows: [string, string][] = [
    ["Name", body.contact.fullName],
    ["Email", body.contact.email],
    ["Phone", body.contact.phone],
    ["Event", body.interest.event],
    ["Interests", body.interest.package],
    ["Guests", String(body.interest.quantity)],
    ["Preferred days", answerValue(body, "Preferred days")],
    ["Company", answerValue(body, "Company")],
    ["Paddock Club type", answerValue(body, "Paddock Club type")],
    ["Grandstand", answerValue(body, "Grandstand")],
    ["Notes", answerValue(body, "Notes")],
    ["Marketing opt-in", body.consent.marketingOptIn ? "Yes" : "No"],
    ["UTM source", answerValue(body, "utm_source")],
    ["UTM medium", answerValue(body, "utm_medium")],
    ["UTM campaign", answerValue(body, "utm_campaign")],
    ["UTM content", answerValue(body, "utm_content")],
    ["fbclid", answerValue(body, "fbclid")],
    ["Landing URL", answerValue(body, "Landing URL")],
    ["Lead ID", body.leadId],
  ];
  const cells = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#666;vertical-align:top">${label}</td><td style="padding:6px 0">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  return `<p>New unassigned 2027 interest registration.</p><table>${cells}</table>`;
}

export function interestNotifyText(body: InterestLeadBody): string {
  return [
    "New unassigned 2027 interest registration.",
    `Name: ${body.contact.fullName}`,
    `Email: ${body.contact.email}`,
    `Phone: ${body.contact.phone}`,
    `Interests: ${body.interest.package}`,
    `Guests: ${body.interest.quantity}`,
    `Days: ${answerValue(body, "Preferred days")}`,
    `Company: ${answerValue(body, "Company")}`,
    `Notes: ${answerValue(body, "Notes")}`,
    `Lead ID: ${body.leadId}`,
  ].join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Fire-and-forget internal email. Never throws to the guest path. */
export async function notifyNewInterestLead(body: InterestLeadBody): Promise<void> {
  const apiKey = process.env["RESEND_API_KEY"]?.trim();
  if (!apiKey) {
    console.warn("[interest] RESEND_API_KEY is not set; skipping notify email");
    return;
  }
  const to = notifyRecipients();
  if (to.length === 0) {
    console.warn("[interest] LEAD_NOTIFY_TO is empty; skipping notify email");
    return;
  }
  const from = process.env["LEAD_NOTIFY_FROM"]?.trim() || "ZK Sports <notifications@zk-sports.com>";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject: `2027 interest — ${body.contact.fullName} — ${body.interest.package}`,
        html: interestNotifyHtml(body),
        text: interestNotifyText(body),
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("[interest] notify email rejected", response.status, detail.slice(0, 500));
    }
  } catch (error) {
    console.error("[interest] notify email failed", error);
  }
}
