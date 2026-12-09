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
import { SATURDAY_ONLY_LIST_USD } from "@/lib/money";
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
      sourceUnitPrice: 5500,
      sourceCurrency: "USD",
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
      sourceUnitPrice: 495,
      sourceCurrency: "USD",
      sellable: 12,
      buyable: true,
      reason: null,
    },
  ],
};

const marsaOverlay: PackageOverlay = {
  slug: "marsa-box",
  currency: "USD",
  fromPrice: 450,
  anyBuyable: true,
  days: [
    {
      day: "Friday",
      packageId: "marsa-fri",
      name: "Friday Marsa Box",
      currency: "USD",
      unitPrice: 450,
      sourceUnitPrice: 450,
      sourceCurrency: "USD",
      sellable: 10,
      buyable: true,
      reason: null,
    },
    {
      day: "Saturday",
      packageId: "marsa-sat",
      name: "Saturday Marsa Box",
      currency: "USD",
      unitPrice: 800,
      sourceUnitPrice: 800,
      sourceCurrency: "USD",
      sellable: 10,
      buyable: true,
      reason: null,
    },
  ],
};

describe("CheckoutPanel promo codes", () => {
  it("applies MBDXBFRI on Friday Skybridge and does not stack 15% on top", async () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "MBDXBFRI" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/Friday Brunch Skybridge Terrace at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "MBDXB15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("15% off")).toBeInTheDocument();
    expect(screen.getAllByText(/1,551\.25/).length).toBeGreaterThan(0);
  });

  it("applies BMFRI on Friday Marsa Box and BM15 on Saturday only", async () => {
    const pkg = getPackage("marsa-box")!;
    render(<CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), { target: { value: "BMFRI" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.click(screen.getByRole("button", { name: /Saturday/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), { target: { value: "BM15" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("15% off Saturday and Sunday Marsa Box")).toBeInTheDocument();
    expect(screen.getAllByText(/2,507\.50/).length).toBeGreaterThan(0);
  });

  it("applies MBDXBFRI from the URL on Friday Brunch without clicking Apply", () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled initialPromoCode="MBDXBFRI" />);
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveClass("border-primary");
    expect(screen.getByText(/Friday Brunch Skybridge Terrace at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · Friday Brunch · MBDXBFRI/)).toBeInTheDocument();
  });

  it("applies BMFRI from the URL on Friday Brunch Marsa Box", () => {
    const pkg = getPackage("marsa-box")!;
    render(<CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled initialPromoCode="BMFRI" />);
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveClass("border-primary");
    expect(screen.getByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
  });

  it("applies ZKADFRI on Friday Marsa Box at AED 650 and does not stack another code", async () => {
    const pkg = getPackage("marsa-box")!;
    render(<CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), { target: { value: "ZKADFRI" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    expect(screen.getByText("ZKADFRI")).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · Friday Brunch · ZKADFRI/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), { target: { value: "ZKADFRI BM15" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("That code isn't recognised.")).toBeInTheDocument();
  });

  it("applies ZKADFRI on Friday Skybridge Terrace at AED 650", async () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), { target: { value: "zkadfri" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/Friday Brunch Skybridge Terrace at AED/)).toBeInTheDocument();
    expect(screen.getByText("ZKADFRI")).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /3-day weekend/i }));
    expect(
      await screen.findByText(
        "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
      ),
    ).toBeInTheDocument();
  });

  it("applies ZKADFRI from the URL on Friday Brunch Marsa Box", () => {
    const pkg = getPackage("marsa-box")!;
    render(<CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled initialPromoCode="ZKADFRI" />);
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveClass("border-primary");
    expect(screen.getByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · Friday Brunch · ZKADFRI/)).toBeInTheDocument();
  });

  it("applies ZKADFRI from the URL on Friday Brunch Skybridge Terrace", () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(
      <CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled initialPromoCode="ZKADFRI" />,
    );
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveClass("border-primary");
    expect(screen.getByText(/Friday Brunch Skybridge Terrace at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · Friday Brunch · ZKADFRI/)).toBeInTheDocument();
  });

  it("shows Saturday Marsa Box at AED 3,500 and still applies ZKADFRI on Friday", async () => {
    const pkg = getPackage("marsa-box")!;
    const saturdayListOverlay: PackageOverlay = {
      ...marsaOverlay,
      days: marsaOverlay.days.map((day) =>
        day.day === "Saturday"
          ? {
              ...day,
              unitPrice: SATURDAY_ONLY_LIST_USD,
              sourceUnitPrice: SATURDAY_ONLY_LIST_USD,
            }
          : day,
      ),
    };
    render(<CheckoutPanel pkg={pkg} overlay={saturdayListOverlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Saturday/i }));
    expect(screen.getAllByText(/3,500/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), { target: { value: "ZKADFRI" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Saturday/i }));
    expect(
      await screen.findByText(
        "ZKADFRI is only valid on Friday Brunch Marsa Box and Friday Brunch Skybridge Terrace.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/3,500/).length).toBeGreaterThan(0);
  });
});
