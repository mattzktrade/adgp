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
import { overlayForSlug, WEBSITE_SOLD_OUT_MESSAGE, type PackageOverlay } from "@/lib/crm-catalog";
import type { CrmCatalogItem } from "@/lib/crm-client";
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
    render(
      <CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled initialPromoCode="MBDXBFRI" />,
    );
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveClass("border-primary");
    expect(screen.getByText(/Friday Brunch Skybridge Terrace at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · Friday Brunch · MBDXBFRI/)).toBeInTheDocument();
  });

  it("applies BMFRI from the URL on Friday Brunch Marsa Box", () => {
    const pkg = getPackage("marsa-box")!;
    render(
      <CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled initialPromoCode="BMFRI" />,
    );
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveClass("border-primary");
    expect(screen.getByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
  });

  it("applies ZKADFRI on Friday Marsa Box at AED 650 and does not stack another code", async () => {
    const pkg = getPackage("marsa-box")!;
    render(<CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "ZKADFRI" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/Friday Brunch Marsa Box at AED/)).toBeInTheDocument();
    expect(screen.getByText("ZKADFRI")).toBeInTheDocument();
    expect(screen.getAllByText(/650/).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · Friday Brunch · ZKADFRI/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "ZKADFRI BM15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("That code isn't recognised.")).toBeInTheDocument();
  });

  it("applies ZKADFRI on Friday Skybridge Terrace at AED 650", async () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "zkadfri" },
    });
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
    render(
      <CheckoutPanel pkg={pkg} overlay={marsaOverlay} checkoutEnabled initialPromoCode="ZKADFRI" />,
    );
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
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "ZKADFRI" },
    });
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

  it("applies F1JEM10 as 10% off Skybridge and hides a second code", async () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    fireEvent.click(screen.getByRole("button", { name: /3-day weekend/i }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "f1jem10" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("10% off")).toBeInTheDocument();
    expect(screen.getByText("F1JEM10")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.getByText(/Per guest · 3-day weekend · F1JEM10/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "F1JEM10 MBDXB15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("That code isn't recognised.")).toBeInTheDocument();
  });

  it("applies F1JEM10 on Club 58 and keeps it off Paddock Club", async () => {
    const pkg = getPackage("club-58")!;
    const clubOverlay: PackageOverlay = {
      slug: "club-58",
      currency: "USD",
      fromPrice: 2498,
      anyBuyable: true,
      days: [
        {
          day: "3-day weekend",
          packageId: "abudhabi-club-58-2026",
          name: "3 Day Club 58",
          currency: "USD",
          unitPrice: 2498,
          sourceUnitPrice: 2498,
          sourceCurrency: "USD",
          sellable: 12,
          buyable: true,
          reason: null,
        },
      ],
    };
    render(<CheckoutPanel pkg={pkg} overlay={clubOverlay} checkoutEnabled />);
    fireEvent.change(screen.getByPlaceholderText("Discount code"), {
      target: { value: "F1JEM10" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("10% off")).toBeInTheDocument();
    expect(screen.getAllByText(/8,257\.50/).length).toBeGreaterThan(0);
  });

  it("does not show a discount field on Paddock Club", () => {
    const paddock = getPackage("paddock-club")!;
    const paddockOverlay: PackageOverlay = {
      slug: "paddock-club",
      currency: "USD",
      fromPrice: 9750,
      anyBuyable: false,
      days: [
        {
          day: "3-day weekend",
          packageId: "paddock",
          name: "3 Day Paddock Club",
          currency: "USD",
          unitPrice: 9750,
          sourceUnitPrice: 9750,
          sourceCurrency: "USD",
          sellable: 0,
          buyable: false,
          reason: "contact",
        },
      ],
    };
    render(<CheckoutPanel pkg={paddock} overlay={paddockOverlay} checkoutEnabled />);
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
  });

  it("applies F1JEM10 from the URL on the default day without stacking a Friday code", () => {
    const pkg = getPackage("skybridge-terrace")!;
    render(
      <CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled initialPromoCode="F1JEM10" />,
    );
    expect(screen.getByRole("button", { name: /3-day weekend/i })).toHaveClass("border-primary");
    expect(screen.getByText("10% off")).toBeInTheDocument();
    expect(screen.getByText("F1JEM10")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    expect(screen.getByText("F1JEM10")).toBeInTheDocument();
    expect(screen.getByText("10% off")).toBeInTheDocument();
    expect(screen.queryByText(/Friday Brunch Skybridge Terrace at AED/)).not.toBeInTheDocument();
  });

  it("defaults Marsa Box to Saturday and marks Friday, Sunday and 3-day sold out", () => {
    const pkg = getPackage("marsa-box")!;
    const item = (
      day: string,
      packageId: string,
      name: string,
      unitPrice: number,
    ): CrmCatalogItem => ({
      slug: "marsa-box",
      day,
      packageId,
      name,
      currency: "USD",
      unitPrice,
      sellable: 10,
      buyable: true,
      reason: null,
    });
    const overlay = overlayForSlug(
      [
        item("3-day weekend", "abudhabi-marsa-box-3days-2026", "3 Day Marsa Box by ZK", 3500),
        item("Friday", "abudhabi-marsa-box-friday-2026", "Friday Marsa Box by ZK", 395),
        item("Saturday", "abudhabi-marsa-box-saturday-2026", "Saturday Marsa Box by ZK", 950),
        item("Sunday", "abudhabi-marsa-box-sunday-2026", "Sunday Marsa Box by ZK", 2750),
      ],
      "marsa-box",
    );
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    expect(screen.getByRole("button", { name: /Saturday/i })).toHaveClass("border-primary");
    expect(screen.getByPlaceholderText("Discount code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Friday Brunch/i })).toHaveTextContent(/Sold out/i);
    expect(screen.getByRole("button", { name: /3-day weekend/i })).toHaveTextContent(/Sold out/i);
    expect(screen.getByRole("button", { name: /Sunday/i })).toHaveTextContent(/Sold out/i);
    fireEvent.click(screen.getByRole("button", { name: /Friday Brunch/i }));
    expect(screen.getByText(WEBSITE_SOLD_OUT_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText("This day is sold out")).toBeInTheDocument();
    expect(screen.queryByText(/From, per guest/)).not.toBeInTheDocument();
    expect(screen.queryByText(/12,875/)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
  });

  it("marks West Grandstand sold out with no checkout field", () => {
    const pkg = getPackage("west-grandstand")!;
    const overlay = overlayForSlug(
      [
        {
          slug: "west-grandstand",
          day: "3-day weekend",
          packageId: "abudhabi-2026-west-grandstand",
          name: "3 Day West Grandstand Tickets",
          currency: "USD",
          unitPrice: 500,
          sellable: 2,
          buyable: true,
          reason: null,
        },
      ],
      "west-grandstand",
    );
    render(<CheckoutPanel pkg={pkg} overlay={overlay} checkoutEnabled />);
    expect(screen.getByText(WEBSITE_SOLD_OUT_MESSAGE)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Discount code")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pay /i })).not.toBeInTheDocument();
  });
});
