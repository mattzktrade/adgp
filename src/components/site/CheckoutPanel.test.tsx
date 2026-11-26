import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="/privacy">{children}</a>,
}));

vi.mock("@/lib/checkout", () => ({
  createCheckoutSession: vi.fn(),
}));

vi.mock("@/lib/submit-enquiry", () => ({
  submitAvailabilityRequest: vi.fn(),
}));

import { CheckoutPanel } from "@/components/site/CheckoutPanel";
import type { PackageOverlay } from "@/lib/crm-catalog";
import { getPackage } from "@/lib/packages";

const overlay: PackageOverlay = {
  slug: "skybridge-terrace",
  currency: "USD",
  fromPrice: 495,
  anyBuyable: true,
  days: [
    {
      day: "3-day weekend",
      packageId: "weekend",
      name: "Weekend Skybridge",
      currency: "USD",
      unitPrice: 5500,
      sellable: 8,
      buyable: true,
      reason: null,
    },
    {
      day: "Friday",
      packageId: "fri",
      name: "Friday Skybridge",
      currency: "USD",
      unitPrice: 495,
      sellable: 12,
      buyable: true,
      reason: null,
    },
  ],
};

describe("CheckoutPanel promo codes", () => {
  it("applies DXBMBFRI on Friday Skybridge and does not stack 15% on top", async () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "DXBMBFRI" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("Friday Skybridge Terrace at $200")).toBeInTheDocument();
    expect(screen.getAllByText(/\$200/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "DXBMB15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("15% off")).toBeInTheDocument();
    expect(screen.getAllByText("$420.75").length).toBeGreaterThan(0);
  });
});
