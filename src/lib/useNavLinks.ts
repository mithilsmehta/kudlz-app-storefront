"use client"

/**
 * ============================================================
 * THE SITE'S PRIMARY NAVIGATION — ONE DEFINITION, TWO RENDERERS
 * ============================================================
 *
 * All of this used to live inside TopNav.tsx, which was fine while the navbar
 * was the only thing that drew it. It is not any more: below `md` TopNav is
 * hidden entirely, and MobileNav renders the same six entries as a drawer.
 *
 * Two renderers reading one source is the whole point of this file. The
 * alternative — MobileNav retyping the entries — means the phone menu and the
 * desktop menu drift the first time someone adds a nav item to one of them,
 * and the drift is invisible until a customer on a phone cannot reach a page
 * that desktop links to plainly.
 *
 * WHAT MOVED, UNCHANGED
 *
 *   NAV_LINKS          the six top-level entries
 *   megaMenuHref()     where a sub-link points, per pet
 *   useNavLinks()      NAV_LINKS resolved against Medusa's live category tree
 *
 * Nothing about the resolution order changed in the move. `useNavLinks` is
 * exactly the two useMemos TopNav used to run inline, so both renderers get
 * the same live category tree, the same Strapi overrides and the same pruning
 * on the same render.
 */

import { useMemo } from "react"

import { categoryMegaMenu } from "@/lib/categoryMenu"
import { getBreedProfile } from "@/lib/breeds"
import { slugify } from "@/lib/slugify"
import type { StrapiPetPage } from "@/lib/strapi"
import {
  catsMenu,
  dogsMenu,
  findCategory,
  findSubcategoryLandingPage,
  type TaxonomyCategory,
  type TaxonomyItem,
} from "@/lib/taxonomy"
import { useMenuCategories } from "@/lib/useSiteContent"

/**
 * Fallback breed column, used only when Strapi's Dogs Page has no breedGrid
 * (or Strapi is unreachable). See DOG_BREEDS_COLUMN's use in NAV_LINKS below.
 */
const DOG_BREEDS_COLUMN: TaxonomyCategory = {
  category: "Shop by Breed",
  slug: "shop-by-breed",
  items: [
    { name: "Labrador Retriever", slug: "labrador" },
    { name: "Golden Retriever", slug: "golden-retriever" },
    { name: "German Shepherd", slug: "german-shepherd" },
    { name: "Beagle", slug: "beagle" },
    { name: "Shih Tzu", slug: "shih-tzu" },
    { name: "Rottweiler", slug: "rottweiler" },
    { name: "Boxer", slug: "boxer" },
    { name: "Indie / Desi", slug: "indie" },
  ],
}

/**
 * Pulls a handful of named items out of an existing taxonomy category and
 * relabels them under a broader heading (e.g. several grooming categories
 * become one "Grooming" column). Reading the items — rather than retyping
 * their names and slugs — means a mega menu link can never drift out of sync
 * with the taxonomy slug the filter sidebar expects.
 */
const pickColumn = (
  label: string,
  picks: { menu: TaxonomyCategory[]; category: string; items: string[] }[],
): TaxonomyCategory => {
  const items: TaxonomyItem[] = []

  for (const pick of picks) {
    const category = findCategory(pick.menu, slugify(pick.category))
    if (!category) continue

    for (const name of pick.items) {
      const item = category.items.find((i) => i.name === name)
      if (item) items.push(item)
    }
  }

  return { category: label, slug: slugify(label), items }
}

/**
 * The full taxonomy (8-9 columns per pet) is exhaustive but overwhelming as a
 * hover menu. These four columns are a curated summary — Food, Grooming,
 * Accessories & Toys, plus a Shop by Breed / Popular Brands column — so the
 * dropdown reads at a glance the way the storefront's other quick-shop menus
 * do, while every link still resolves through the same taxonomy slugs.
 *
 * Used as the fallback whenever the Strapi Dogs/Cats Page has no
 * megaMenuCategories seeded — see petMegaMenu() below.
 */
const DOG_MEGA_MENU: TaxonomyCategory[] = [...dogsMenu, DOG_BREEDS_COLUMN]

const CAT_MEGA_MENU: TaxonomyCategory[] = [...catsMenu]

/**
 * Cat mega-menu sub-links land on the dedicated /cat page's own filters when
 * the item corresponds to something in that page's demo catalogue, rather
 * than only ever deep-linking into the generic /products listing. Items with
 * no counterpart in the Cat page's catalogue (collars, leashes, beds, tick &
 * flea, towels & wipes, ball & chaser toys — see lib/catProducts.ts) keep
 * falling back to /products: inventing a filter for products that don't
 * exist there would just show an empty grid.
 */
const CAT_MENU_ITEM_TO_CAT_PAGE: Record<string, Record<string, string>> = {
  "Dry Food": { category: "Dry Food" },
  "Wet Food": { category: "Wet Food" },
  "Kitten Food": { lifeStage: "Kitten" },
  "Shampoos & Conditioners": { subType: "Shampoo" },
  "Brushes & Combs": { subType: "Brushes & Combs" },
  Litter: { subType: "Cat Litter" },
  "Cat Teasers": { subType: "Teaser Wands" },
}

/** Brand names on the Cat page's own catalogue (lib/catProducts.ts FEATURED_BRANDS). */
const CAT_PAGE_BRANDS = new Set([
  "Royal Canin",
  "Bellotta",
  "Jinny",
  "Drools",
  "JerHigh",
  "PoodleMart",
])

const catMegaMenuHref = (
  column: TaxonomyCategory,
  entry: TaxonomyItem,
): string | null => {
  if (column.slug === "popular-brands") {
    return CAT_PAGE_BRANDS.has(entry.name)
      ? `/cat?brand=${encodeURIComponent(entry.name)}`
      : null
  }
  const params = CAT_MENU_ITEM_TO_CAT_PAGE[entry.name]
  if (!params) return null
  const query = new URLSearchParams(params).toString()
  return `/cat?${query}`
}

/**
 * Dog mega-menu sub-links land on the dedicated /dog page's own filters —
 * same rationale as CAT_MENU_ITEM_TO_CAT_PAGE above. Items with no
 * counterpart in the Dog page's demo catalogue (fresh food, towels & wipes,
 * tick & flea solutions, collars, leashes, beds — see lib/dogProducts.ts)
 * keep falling back to /products.
 */
const DOG_MENU_ITEM_TO_DOG_PAGE: Record<string, Record<string, string>> = {
  "Dry Food": { category: "Dry Food" },
  "Wet Food": { category: "Wet Food" },
  "Puppy Food": { lifeStage: "Puppy" },
  "Training Treats": { subType: "Training Treats" },
  "Shampoos & Conditioners": { subType: "Shampoo" },
  "Diapers & Training Pads": { subType: "Training Pads" },
  "Brushes & Combs": { subType: "Brushes & Combs" },
  "Chew Toys": { subType: "Chew Toys" },
  "Ball & Fetch Toys": { subType: "Ball & Fetch Toys" },
}

const dogMegaMenuHref = (
  column: TaxonomyCategory,
  entry: TaxonomyItem,
): string | null => {
  if (column.slug === "shop-by-breed") {
    /*
     * The breed's own page, when the registry knows the breed.
     *
     * This used to point at `/dog?breed=<Name>` — a third breed URL scheme
     * alongside `/products?breed=<slug>` and the homepage strip, keyed on the
     * display name rather than a slug. Breeds now have a real destination, so
     * the menu goes there; anything the registry does not know still falls
     * through to the catalogue filter below.
     */
    if (getBreedProfile(entry.slug)) return `/shop-by-need/${entry.slug}`
    return `/products?pet=dogs&breed=${encodeURIComponent(entry.slug)}`
  }
  const params = DOG_MENU_ITEM_TO_DOG_PAGE[entry.name]
  if (!params) return null
  const query = new URLSearchParams(params).toString()
  return `/dog?${query}`
}

/**
 * Resolves the href for one mega-menu sub-link, whichever pet the column
 * belongs to.
 *
 * The static /category/[slug]/[item] registry (built from the same
 * dogsMenu/catsMenu this column comes from) wins first whenever it has an
 * entry, ahead of the /dog and /cat page deep-links: those land on a
 * client-filtered demo listing, while the dedicated page is a real,
 * indexable URL — the whole point of building it. Breed and brand columns
 * aren't in that registry (taxonomy.ts excludes Popular Brands, and Shop by
 * Breed is appended separately, below), so they fall through unaffected.
 * Anything left over — a CMS-sourced category with no local mapping —
 * still falls back to /products with the query params
 * app/products/page.tsx already parses (`sub`, `breed`, `brand`).
 */
export const megaMenuHref = (
  pet: NavItem["pet"],
  column: TaxonomyCategory,
  entry: TaxonomyItem,
): string => {
  /* Built from the live category tree, which already knows its destination. */
  if (entry.href) return entry.href

  if (pet === "dogs" || pet === "cats") {
    if (findSubcategoryLandingPage(column.slug, entry.slug)) {
      return `/category/${column.slug}/${entry.slug}?pet=${pet}`
    }
  }

  if (pet === "cats") {
    const href = catMegaMenuHref(column, entry)
    if (href) return href
  }
  if (pet === "dogs") {
    const href = dogMegaMenuHref(column, entry)
    if (href) return href
  }
  if (column.slug === "shop-by-breed") return `/products?breed=${entry.slug}`
  if (column.slug === "popular-brands") {
    return `/products?pet=${pet}&brand=${encodeURIComponent(entry.name)}`
  }
  return `/products?pet=${pet}&sub=${entry.slug}`
}

/**
 * Where a mega-menu COLUMN heading itself points — as opposed to
 * megaMenuHref, which resolves one of its sub-links.
 *
 * "Shop by Breed" and "Popular Brands" already have their own dedicated
 * section (/shop-by-need, /shop-by-brand). Everything else — static
 * taxonomy column or live Medusa category — gets an indexable /category
 * page: a static column's slug resolves against the prebuilt taxonomy
 * registry, a live column's slug (its category handle) resolves against the
 * live tree on demand. See app/category/[...path]/page.tsx.
 *
 * `pet` is the menu the column sits in: a category shared by both pets shows
 * only that pet's section when it carries ?pet=.
 */
export const categoryColumnHref = (column: TaxonomyCategory, pet?: NavItem["pet"]): string => {
  if (column.slug === "shop-by-breed") return "/shop-by-need"
  if (column.slug === "popular-brands") return "/shop-by-brand"
  const href = `/category/${encodeURIComponent(column.slug)}`
  return pet ? `${href}?pet=${pet}` : href
}

export interface NavItem {
  label: string
  href: string
  menu?: TaxonomyCategory[]
  pet?: "dogs" | "cats"
  /** Show the promo teaser card as the last cell of the grid. */
  showPromo?: boolean
}

/**
 * The site's primary nav, and the single source of truth for it.
 *
 * Deliberately NOT read from Strapi's Header entry any more. Every href here is
 * a route that ships with the storefront, so the storefront owns the list: an
 * editor adding a Header row cannot conjure a page, and a missing row must not
 * be able to hide one that exists.
 */
const NAV_LINKS: NavItem[] = [
  {
    label: "Dogs",
    href: "/dog",
    pet: "dogs",
    menu: DOG_MEGA_MENU,
    showPromo: true,
  },
  {
    label: "Cats",
    href: "/cat",
    pet: "cats",
    menu: CAT_MEGA_MENU,
    showPromo: true,
  },
  /*
   * Labelled "Shop by Need" but pointing at the breed directory, which is what
   * the nav slot was asked to read. /shop-by-need itself is only a redirect to
   * the same place now, so this links straight through rather than via it.
   */
  { label: "Shop by Need", href: "/shop-by-need" },
  { label: "Shop by Brand", href: "/shop-by-brand" },
  { label: "Kudlz & Care", href: "/kudlz-care" },
  // Last, so TopNav can push it to the far right of the bar.
  { label: "Offers", href: "/offers" },
]

/*
 * NUTRITION & SUPPLEMENTS AND SERVICES WERE REMOVED FROM THIS LIST, NOT FROM
 * THE SITE. /nutrition-supplements, /services and /services/[serviceId] are all
 * still routed, still render, and are still linked from elsewhere — the
 * homepage's Services section and the Dogs/Cats mega menus among them. They are
 * simply no longer top-level nav entries.
 *
 * Restoring either one is one line back into the array above.
 */

/**
 * Turns a Strapi Dogs/Cats Page's megaMenuCategories into the TaxonomyCategory
 * shape the mega-menu render code already expects, appending Popular Brands
 * and (dogs only) Shop by Breed columns at the end — matching the placement
 * dogsMenu/catsMenu already use in @/lib/taxonomy.
 *
 * Returns undefined when the CMS page has no categories, which is the
 * caller's cue to fall back to the hardcoded taxonomy menu instead.
 */
function petMegaMenu(
  petPage: StrapiPetPage | null,
  pet: "dogs" | "cats",
): TaxonomyCategory[] | undefined {
  if (!petPage || petPage.megaMenuCategories.length === 0) return undefined

  const categories: TaxonomyCategory[] = petPage.megaMenuCategories.map(
    (c) => ({
      category: c.label,
      slug: slugify(c.label),
      items: c.items.map((i) => ({ name: i.label, slug: slugify(i.label) })),
    }),
  )

  if (petPage.popularBrands.length > 0) {
    categories.push({
      category: "Popular Brands",
      slug: "popular-brands",
      items: petPage.popularBrands.map((b) => ({
        name: b.label,
        slug: slugify(b.label),
      })),
    })
  }

  if (pet === "dogs" && petPage.breedGrid.length > 0) {
    categories.push({
      category: "Shop by Breed",
      slug: "shop-by-breed",
      items: petPage.breedGrid.map((b) => ({
        name: b.name,
        slug: slugify(b.name),
      })),
    })
  }

  return categories
}

/**
 * Columns that filter on brand and breed rather than on categories, so the
 * category tree has nothing to say about them; they come from the static menu.
 */
const NON_CATEGORY_COLUMNS = new Set(["shop-by-breed", "popular-brands"])

/**
 * NAV_LINKS, with the Dogs and Cats category columns taken from Medusa's live
 * category tree (already scoped to this channel and pruned by the backend).
 *
 * No hardcoded fallback: when the tree is missing (failed request, older
 * backend) the dropdown shows no category columns rather than the supplier
 * taxonomy, whose entries mostly have no products behind them.
 */
export function useNavLinks(): NavItem[] {
  const menuCategories = useMenuCategories()

  return useMemo<NavItem[]>(
    () =>
      NAV_LINKS.map((item) => {
        if (item.pet !== "dogs" && item.pet !== "cats") return item

        const extraColumns = (item.pet === "dogs" ? DOG_MEGA_MENU : CAT_MEGA_MENU).filter((c) =>
          NON_CATEGORY_COLUMNS.has(c.slug),
        )
        return {
          ...item,
          menu: categoryMegaMenu(menuCategories, item.pet, extraColumns) ?? extraColumns,
        }
      }),
    [menuCategories],
  )
}
