"use client"

/**
 * Carries the CMS content that every page needs — homepage section headings,
 * brand identity, header chrome — from the server into the client tree.
 *
 * Why a provider rather than each component fetching for itself:
 *
 *   - The values are server-rendered, so they appear in the initial HTML. The
 *     previous per-component `useEffect` fetch meant the page painted the
 *     hardcoded fallback first and swapped to the CMS value after hydration,
 *     which looked exactly like "Strapi is not connected".
 *   - One request per page load instead of one per component.
 *   - No client-side fetching at all, so a render loop cannot turn into a
 *     request storm against Strapi.
 *
 * The layout fetches these and passes them in; a missing value falls back to
 * the literal each component supplies.
 */

import { createContext, useContext } from "react"
import type { MenuCounts } from "@/lib/api"
import type {
  StrapiFooter,
  StrapiHeader,
  StrapiHomePage,
  StrapiStore,
  StrapiPetPage,
  StrapiPageText,
} from "@/lib/strapi"

export interface SiteContent {
  homePage: StrapiHomePage | null
  store: StrapiStore | null
  header: StrapiHeader | null
  /** The Footer entry's link columns, for the footer of the redesigned pages (components/Shell.tsx). */
  footer: StrapiFooter | null
  /**
   * Dogs/Cats page content, needed site-wide because TopNav's mega-menu
   * dropdowns render on every page, not just /dogs and /cats.
   */
  dogsPage: StrapiPetPage | null
  catsPage: StrapiPetPage | null
  /**
   * How many published products sit behind each mega menu entry, so TopNav can
   * hide the ones that lead to an empty list.
   *
   * Carried here for exactly the reason this provider exists. A client-side
   * fetch would paint the full eighty-entry taxonomy first and prune it after
   * hydration — a visible flash of categories that then vanish, which is worse
   * than the phantom entries it is meant to fix. Server-rendered, it is right
   * in the first HTML.
   *
   * NULL means the count could not be read, and TopNav then shows every entry
   * rather than blanking the nav over a network blip. An empty `counts` with
   * `total: 0` is a real answer and does hide everything.
   */
  menuCounts: MenuCounts | null
  /** Text and pictures of the other pages (Strapi: Page Text), by page. See usePageCopy. */
  pageTexts: Record<string, StrapiPageText> | null
}

const SiteContentContext = createContext<SiteContent>({
  homePage: null,
  store: null,
  header: null,
  footer: null,
  dogsPage: null,
  catsPage: null,
  menuCounts: null,
  pageTexts: null,
})

export function SiteContentProvider({
  content,
  children,
}: {
  content: SiteContent
  children: React.ReactNode
}) {
  return (
    <SiteContentContext.Provider value={content}>
      {children}
    </SiteContentContext.Provider>
  )
}

export function useSiteContent(): SiteContent {
  return useContext(SiteContentContext)
}
