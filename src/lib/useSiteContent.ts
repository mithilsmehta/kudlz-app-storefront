"use client"

/**
 * Access to the CMS strings that used to be hardcoded in each component.
 *
 * These read from SiteContentProvider, which the root layout fills in on the
 * server — so the values are in the initial HTML rather than arriving after
 * hydration. Each hook takes the literal it replaces as a fallback, so an
 * unreachable Strapi or an empty field leaves the page as it was.
 */

import { useSiteContent } from "@/components/SiteContentProvider"
import type { StrapiCookieBanner, StrapiHomePage } from "@/lib/strapi"

/** One string from the Home Page entry, e.g. "brandsSectionTitle". */
export function useHomepageField(
  field: keyof StrapiHomePage,
  fallback: string
): string {
  const { homePage } = useSiteContent()
  const value = homePage?.[field]

  return typeof value === "string" && value ? value : fallback
}

/** The whole Home Page entry, for components needing several fields at once. */
export function useHomepage(): StrapiHomePage | null {
  return useSiteContent().homePage
}

/** Brand name and header chrome (search placeholder, logo tagline, icon labels), from Store and Header. */
export function useBrand() {
  const { store, header } = useSiteContent()

  return {
    brandName: store?.name || "KUDLZ",
    logoUrl: header?.logoUrl,
    searchPlaceholder:
      header?.searchPlaceholder || "Search for food, toys, treats...",
    logoTagline: header?.logoTagline || "Kuddle. Love. Delivered.",
    accountLabel: header?.accountLabel || "My Pet",
    cartLabel: header?.cartLabel || "Cart",
    deliveryLocationLabel: header?.deliveryLocationLabel || "Detect location",
  }
}

/** Wording for the cookie-consent banner. Undefined fields fall back to the hardcoded defaults CookieBanner.tsx already had. */
export function useCookieBanner(): StrapiCookieBanner | undefined {
  return useSiteContent().store?.cookieBanner
}

/** Dogs/Cats page content, for TopNav's mega-menu and the /dogs, /cats landing pages. */
export function usePetPage(pet: "dogs" | "cats") {
  const { dogsPage, catsPage } = useSiteContent()
  return pet === "dogs" ? dogsPage : catsPage
}

/**
 * The live category tree behind the mega menu, already scoped to this
 * storefront's sales channel and stripped of branches with no products.
 *
 * Undefined means the backend answered without it — an older deployment, or a
 * failed request. The menu then falls back to the hardcoded taxonomy, which is
 * why this is not narrowed to an empty array here: "no categories" and "no
 * answer" have to stay distinguishable by the caller.
 */
export function useMenuCategories() {
  return useSiteContent().menuCounts?.categories
}
