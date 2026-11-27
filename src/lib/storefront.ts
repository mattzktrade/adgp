import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { loadCatalogOverlays, loadPackageOverlay, presentmentOverlay } from "@/lib/crm-catalog";
import { isCheckoutReady } from "@/lib/crm-client";

export const loadPackageStorefront = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(80) }))
  .handler(async ({ data }) => {
    const overlay = presentmentOverlay(await loadPackageOverlay(data.slug));
    return { overlay, checkoutEnabled: isCheckoutReady() };
  });

export const loadListingStorefront = createServerFn({ method: "GET" }).handler(async () => {
  const overlays = Object.fromEntries(
    [...(await loadCatalogOverlays())].map(([slug, overlay]) => [slug, presentmentOverlay(overlay)]),
  );
  return { overlays, checkoutEnabled: isCheckoutReady() };
});
