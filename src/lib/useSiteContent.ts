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

/**
 * The text of the home page, one line at a time, from Strapi (Home Page > Page text). `t("offers.shop-treats", "Shop treats")`
 * returns what the editor wrote for that line, or the built-in text when the line is empty or missing.
 */
export function useHomeCopy(): (key: string, fallback: string) => string {
  const copy = useSiteContent().homePage?.copy
  return (key, fallback) => copy?.[key] || fallback
}

/**
 * A picture of the home page from Strapi (Home Page > Page pictures). `img("festive.photo", "/images/photos/festive-pair.webp")`
 * returns the uploaded picture's address, or the built-in one when none is uploaded.
 */
export function useHomeImage(): (key: string, fallback: string) => string {
  const images = useSiteContent().homePage?.copyImages
  return (key, fallback) => images?.[key]?.url || fallback
}

/** A home picture's description from Strapi (Home Page > Page pictures > Alt), or the built-in one. */
export function useHomeImageAlt(): (key: string, fallback: string) => string {
  const images = useSiteContent().homePage?.copyImages
  return (key, fallback) => images?.[key]?.alt || fallback
}

/** The key a shop label (sort option, price range, pet or category name) is looked up by: "Under ₹500" -> under-500. */
export const shopLabelKey = (label: string) => "shop.label." + label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** Names of the shop's filters and sort options, from Strapi (Page Text "Shop pages", shop.label.*), else as built in. */
export function useShopLabel(): (label: string) => string {
  const copy = useSiteContent().pageTexts?.shop?.copy
  return (label) => copy?.[shopLabelKey(label)] || label
}

/** Client components: a line of one page's text from Strapi (Page Text), or the built-in text. */
export function usePageCopy(page: string): (key: string, fallback: string) => string {
  const copy = useSiteContent().pageTexts?.[page]?.copy
  return (key, fallback) => copy?.[key] || fallback
}

/** Client components: a picture of one page from Strapi (Page Text), or the built-in one. */
export function usePageImage(page: string): (key: string, fallback: string) => string {
  const images = useSiteContent().pageTexts?.[page]?.images
  return (key, fallback) => images?.[key]?.url || fallback
}

/**
 * The /dog and /cat pages: a line from Strapi's Dogs page / Cats page, else from the older shared
 * Page Text "Dog and Cat pages", else the built-in text.
 */
export function usePetPageCopy(pet: "dog" | "cat"): (key: string, fallback: string) => string {
  const texts = useSiteContent().pageTexts
  const own = texts?.[`${pet}-page`]?.copy
  const shared = texts?.["pet-store"]?.copy
  return (key, fallback) => own?.[key] || shared?.[key] || fallback
}

/** The /dog and /cat pages: a picture from Strapi's Dogs page / Cats page, else Page Text "Dog and Cat pages", else the built-in one. */
export function usePetPageImage(pet: "dog" | "cat"): (key: string, fallback: string) => string {
  const texts = useSiteContent().pageTexts
  const own = texts?.[`${pet}-page`]?.images
  const shared = texts?.["pet-store"]?.images
  return (key, fallback) => own?.[key]?.url || shared?.[key]?.url || fallback
}

/** Brand name and header chrome (search placeholder, logo tagline, icon labels), from Store and Header. */
export function useBrand() {
  const { store, header } = useSiteContent()

  return {
    brandName: store?.name || "KUDLZ",
    logoUrl: header?.logoUrl,
    searchPlaceholder:
      header?.searchPlaceholder || "Search for food, toys, treats...",
    logoTagline: header?.logoTagline || "All Heart . All Paws . All Yours .",
    accountLabel: header?.accountLabel || "My Pet",
    cartLabel: header?.cartLabel || "Cart",
    deliveryLocationLabel: header?.deliveryLocationLabel || "Detect location",
    // The button at the right end of the category row (Strapi: Header > CTA label / CTA URL).
    ctaLabel: header?.ctaLabel,
    ctaUrl: header?.ctaUrl,
  }
}

/** Header > Nav links: the category row's names, matched to its items by URL. Empty = the built-in names. */
export function useHeaderNavLinks() {
  return useSiteContent().header?.navLinks ?? []
}

type FooterSocial = { label: string; icon: string; href: string }

/**
 * The redesigned pages' footer (components/Shell.tsx and profile-design/Shell.tsx), all from Strapi with the
 * footer's own FOOTER copy wherever Strapi is empty:
 *   tagline, contact, social links   Store (a social icon is matched to Social links by its label)
 *   link columns                     Footer > Columns, the same columns the main footer shows
 *   policy links, "Operated by"      Page Text "Header & footer", and Store > Legal entity for the company and GSTIN
 */
export function useFooterDetails(fallback: {
  tagline: string
  contact: { email: string; phone: string; whatsapp: string }
  socials: FooterSocial[]
  cols: { title: string; links: [string, string][] }[]
  legal: [string, string][]
  legalLine: string
}) {
  const { store, footer } = useSiteContent()
  const t = usePageCopy("site")
  const [fineStart, fineEnd] = fallback.legalLine.split(" Operated by ")
  const entity = store?.legalEntity
  // the five policy links, in the footer's order: privacy, terms, cookies, disclaimer, grievance
  const legalKeys = [
    [t("site.legal-privacy", "Privacy Policy"), t("site.legal-privacy-url", "/privacy-policy")],
    [t("site.legal-terms", "Terms & Conditions"), t("site.legal-terms-url", "/terms-and-conditions")],
    [t("site.legal-cookies", "Cookie Settings"), t("site.legal-cookies-url", "/cookie-policy")],
    [t("site.legal-disclaimer", "Disclaimer"), t("site.legal-disclaimer-url", "/disclaimer")],
    [t("site.legal-grievance", "Grievance Redressal"), t("site.legal-grievance-url", "/grievance-redressal")],
  ] as [string, string][]
  return {
    cols: footer?.columns?.some((c) => c.title && c.links?.length)
      ? footer.columns.map((c) => ({ title: c.title, links: c.links.map((l) => [l.label, l.url] as [string, string]) }))
      : fallback.cols,
    legal: legalKeys.length === fallback.legal.length ? legalKeys : fallback.legal,
    fineStart: store?.copyrightText || (store?.name ? `© ${new Date().getFullYear()} ${store.name}. ${t("site.footer-rights", "All rights reserved.")}` : fineStart),
    fineEnd: entity?.legalEntityName
      ? `${t("site.footer-operated-by", "Operated by")} ${entity.legalEntityName}${entity.gstin ? `, ${t("site.footer-gstin", "GSTIN")} ${entity.gstin}` : ""}.`
      : `Operated by ${fineEnd}`,
    partOf: t("site.footer-part-of", "A part of"),
    whatsappLabel: t("site.footer-whatsapp", "WhatsApp"),
    tagline: store?.tagline || fallback.tagline,
    contact: {
      email: store?.contactEmail || fallback.contact.email,
      phone: store?.contactPhone || fallback.contact.phone,
      whatsapp: store?.whatsappNumber || fallback.contact.whatsapp,
    },
    socials: fallback.socials.map((s) => ({
      ...s,
      href: store?.socialLinks?.find((l) => l.platform === s.label.toLowerCase())?.url || s.href,
    })),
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
