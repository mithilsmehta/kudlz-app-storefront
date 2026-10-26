/**
 * Mega menu / filter taxonomy sourced from Supertails_MegaMenu_Taxonomy_1_1.xlsx
 * (Dogs, Cats and Shop By Breed sheets). This is catalogue-shaped
 * data, not Medusa data: the live seeded catalog (see productFacets.ts) is far
 * smaller than this taxonomy, so most of these categories/items will show a
 * (0) count until more products are seeded with matching metadata — same
 * accepted gap as the pre-existing brand list (see ShopByBrand.tsx).
 *
 * `slug` on every item/category is derived once here with slugify() so the
 * mega menu links and the filter sidebar checkboxes always agree on the same
 * value, instead of each independently slugging a label.
 */

import { slugify } from "@/lib/slugify"

export interface TaxonomyItem {
  name: string
  slug: string
  badge?: string
  /**
   * A ready-made destination, overriding the slug-based href the mega menu
   * would otherwise derive.
   *
   * Set only on columns built from the live Medusa category tree, whose
   * entries are addressed by category handle (`/products?c=<handle>`) rather
   * than by the taxonomy subcategory slug the hardcoded menus use. The
   * hardcoded menus leave it unset and resolve exactly as they always have.
   */
  href?: string
}

export interface TaxonomyCategory {
  category: string
  slug: string
  items: TaxonomyItem[]
}

const withSlugs = (categories: { category: string; items: { name: string; badge?: string }[] }[]): TaxonomyCategory[] =>
  categories.map((c) => ({
    category: c.category,
    slug: slugify(c.category),
    items: c.items.map((i) => ({ ...i, slug: slugify(i.name) })),
  }))

export const dogsMenu: TaxonomyCategory[] = withSlugs([
  { category: "Dog Food", items: [
    { name: "Dry Food" }, { name: "Wet Food" }, { name: "Puppy Food" },
    { name: "Grain Free Food" }, { name: "Baked Dry Food" }, { name: "Veg Dog Food" },
    { name: "Fresh Food" }, { name: "Prescription Diet" },
  ]},
  { category: "Dog Treats & Chews", items: [
    { name: "Biscuits" }, { name: "Bones, Dental & Calcium Treats" }, { name: "Creamy & Lickable Treats" },
    { name: "Creamy & Soft Treats" }, { name: "Dehydrated Chews" }, { name: "Jerky & Meaty Treats" },
    { name: "Sticks" }, { name: "Treat Kits & Combos" },
  ]},
  { category: "Walk & Travel Essentials", items: [
    { name: "Collars" }, { name: "Leashes" }, { name: "Harnesses" }, { name: "GPS Tracker" },
    { name: "Carriers & Travel Supplies" }, { name: "Cages & Crates" }, { name: "Accessories" },
  ]},
  { category: "Dog Toys", items: [
    { name: "Chew Toys" }, { name: "Smart & Interactive Toys" }, { name: "Plush & Soft Toys" },
    { name: "Rope & Tug Toys" }, { name: "Ball & Fetch Toys" }, { name: "Squeaky Toys" },
    { name: "Treat Dispensing Toys" },
  ]},
  { category: "Dog Clothing", items: [
    { name: "Ethnic Wear" }, { name: "Tshirts & Shirts" }, { name: "Jackets" }, { name: "Hoodies" },
    { name: "Sweaters" }, { name: "Ear Muffs" }, { name: "Bandanas & Bow-ties" }, { name: "Boots & Socks" },
    { name: "Caps" }, { name: "Winter Wear" }, { name: "Summer Wear" },
  ]},
  { category: "Grooming & Hygiene", items: [
    { name: "Shampoos & Conditioners" }, { name: "Tick & Flea Solutions" }, { name: "Brushes & Combs" },
    { name: "Grooming Tools" }, { name: "Trimmers & Nail Clippers" }, { name: "Paw & Nail care" },
    { name: "Oral Care" }, { name: "Deodorants & Perfumes" }, { name: "Towels & Wipes" },
    { name: "Diapers & Training Pads" }, { name: "Cleaning & Waste disposal" }, { name: "Pet Safe Cleaners" },
  ]},
  { category: "Bowls & Feeders", items: [
    { name: "Water Fountain" }, { name: "Food & Water Dispensers" }, { name: "Steel bowls" },
    { name: "Elevated bowls" }, { name: "Slow Feeders & Licky Mats" }, { name: "Printed Bowls" },
    { name: "Dual bowls" }, { name: "Plastic Bowls" },
  ]},
  { category: "Dog Beds & Mats", items: [
    { name: "Cooling Mats" }, { name: "Beds" }, { name: "Mats" }, { name: "Elevated Beds" },
    { name: "Cushions & Blankets" }, { name: "Furniture" }, { name: "Luxury Collection" },
  ]},
  { category: "Dog Fashion", items: [
    { name: "Bandanas" }, { name: "Dresses & Frocks" }, { name: "Dungarees" }, { name: "Frocks" },
    { name: "Kurtas" }, { name: "Lehengas" }, { name: "Sherwanis & Koti Sets" }, { name: "Shirts" },
    { name: "T-Shirts" },
  ]},
  { category: "Popular Brands", items: [
    { name: "Henlo" }, { name: "Skatrs" }, { name: "Drools" },
    { name: "Royal Canin" }, { name: "Pedigree" }, { name: "Farmina N&D" }, { name: "Carniwel" },
    { name: "Petstar" }, { name: "Kennel Kitchen" }, { name: "Pro Plan" },
    { name: "Bark Out Loud" },
  ]},
])

export const catsMenu: TaxonomyCategory[] = withSlugs([
  { category: "Cat Food", items: [
    { name: "Dry Food" }, { name: "Wet Food" }, { name: "Kitten Food" }, { name: "Premium Food" },
  ]},
  { category: "Cat Treats", items: [
    { name: "Biscuits" }, { name: "Bones, Dental & Calcium Treats" }, { name: "Creamy & Lickable Treats" },
    { name: "Creamy & Soft Treats" }, { name: "Dehydrated Chews" }, { name: "Jerky & Meaty Treats" },
    { name: "Sticks" }, { name: "Treat Kits & Combos" },
  ]},
  { category: "Cat Litter Supplies", items: [
    { name: "Litter" }, { name: "Litter Boxes & Toilets" }, { name: "Cleaning & Deodorizers" },
    { name: "Scooper & Waste Disposal" }, { name: "Scented Litter" }, { name: "Unscented Litter" },
    { name: "Flushable Litter" }, { name: "Scoopy" },
  ]},
  { category: "Cat Toys", items: [
    { name: "Cat Teasers" }, { name: "Ball & Chaser Toys" }, { name: "Catnip Toys" },
    { name: "Plush Toys" }, { name: "Cat Trees & Scratchers" }, { name: "Smart & Interactive Toys" },
  ]},
  { category: "Cat Walk & Travel Supplies", items: [
    { name: "GPS Tracker" }, { name: "Collars" }, { name: "Leashes" }, { name: "Harnesses" },
    { name: "Bells & Tags" }, { name: "Carriers & Travel Supplies" }, { name: "Cages & Crates" },
  ]},
  { category: "Cat Clothing", items: [
    { name: "Ethnic Wear" }, { name: "Dresses" }, { name: "Tshirts & Shirts" }, { name: "Kurtas" },
    { name: "Lehangas" }, { name: "Jackets & Sweaters" }, { name: "Hoodies" }, { name: "Bells & Tags" },
    { name: "Bandanas & Bowties" }, { name: "Raincoats" },
  ]},
  { category: "Bowls & Feeders", items: [
    { name: "Water Fountain" }, { name: "Food & Water Dispenser" }, { name: "Steel Bowls" },
    { name: "Printed Bowls" }, { name: "Plastic Bowls" }, { name: "Slow Feeders & Licky mats" },
  ]},
  { category: "Cat Grooming", items: [
    { name: "Shampoos & Conditioners" }, { name: "Brushes & Combs" }, { name: "Paw & Nail Care" },
    { name: "Ear & eye care" }, { name: "Trimmers & Nail Clippers" }, { name: "Grooming Tools" },
    { name: "Towels & Wipes" }, { name: "Deodorants & Perfumes" }, { name: "Anti tick & flea" },
  ]},
  { category: "Beds, Mats & Tents", items: [
    { name: "Beds" }, { name: "Mats" }, { name: "Cooling Mats" }, { name: "Blankets & Cushions" },
    { name: "Furniture" }, { name: "Cat Houses" }, { name: "Cat Trees, Condos & Scratchers" },
  ]},
  { category: "Health & Wellness", items: [
    { name: "Supplements" }, { name: "Anti Tick & Fleas" }, { name: "Calming Aids" },
    { name: "Health Care Aids" }, { name: "Deworming" }, { name: "Prescription Diet" },
  ]},
  { category: "Cat Fashion", items: [
    { name: "Bandanas" }, { name: "Dresses & Frocks" }, { name: "Dungarees" }, { name: "Frocks" },
    { name: "Kurtas" }, { name: "Lehengas" }, { name: "Sherwanis & Koti Sets" }, { name: "Shirts" },
    { name: "T-Shirts" },
  ]},
  { category: "Popular Brands", items: [
    { name: "Felix" }, { name: "Drools" }, { name: "Farmina N&D" },
    { name: "Scoopy" }, { name: "Sheba" }, { name: "Whiskas" },
    { name: "Royal Canin" }, { name: "Skatrs" }, { name: "Carniwel" },
  ]},
])

const brandsOf = (menu: TaxonomyCategory[]): string[] =>
  menu.find((c) => c.category === "Popular Brands")?.items.map((i) => i.name) ?? []

export const allDogBrands = brandsOf(dogsMenu)
export const allCatBrands = brandsOf(catsMenu)
export const allBrands = Array.from(new Set([...allDogBrands, ...allCatBrands]))

export const findCategory = (
  menu: TaxonomyCategory[],
  categorySlug: string
): TaxonomyCategory | undefined => menu.find((c) => c.slug === categorySlug)

export const findItemLabel = (menu: TaxonomyCategory[], itemSlug: string): string | undefined => {
  for (const cat of menu) {
    const item = cat.items.find((i) => i.slug === itemSlug)
    if (item) return item.name
  }
  return undefined
}

/** Item label plus the label of the taxonomy category (column) it lives under — used for breadcrumbs. */
export const findItemWithCategory = (
  menu: TaxonomyCategory[],
  itemSlug: string
): { categoryLabel: string; itemLabel: string } | undefined => {
  for (const cat of menu) {
    const item = cat.items.find((i) => i.slug === itemSlug)
    if (item) return { categoryLabel: cat.category, itemLabel: item.name }
  }
  return undefined
}

/**
 * ============================================================
 * CATEGORY LANDING REGISTRY — /category/[slug]
 * ============================================================
 *
 * The mega menu's top-level columns ("Dog Food", "Dog Treats & Chews", ...)
 * get their own indexable, server-rendered page instead of only being a
 * heading over a `/products?pet=&sub=` filter link. "Popular Brands" is
 * excluded — that shopping axis already has its own dedicated section at
 * /shop-by-brand, and a brand isn't a category.
 *
 * A handful of column names are shared verbatim between dogsMenu and
 * catsMenu ("Bowls & Feeders", "Pet Fashion"), so this is built by slug
 * rather than by array position: a shared slug becomes one page with a
 * section per pet, rather than two pages competing for the same URL.
 */

export interface CategoryLandingPage {
  slug: string
  name: string
  pets: { pet: "dogs" | "cats"; category: TaxonomyCategory }[]
}

const CATEGORY_LANDING_EXCLUDE = new Set(["popular-brands"])

const buildCategoryLandingPages = (): CategoryLandingPage[] => {
  const bySlug = new Map<string, CategoryLandingPage>()

  const add = (pet: "dogs" | "cats", menu: TaxonomyCategory[]) => {
    for (const category of menu) {
      if (CATEGORY_LANDING_EXCLUDE.has(category.slug)) continue

      const existing = bySlug.get(category.slug)
      if (existing) {
        existing.pets.push({ pet, category })
      } else {
        bySlug.set(category.slug, {
          slug: category.slug,
          name: category.category,
          pets: [{ pet, category }],
        })
      }
    }
  }

  add("dogs", dogsMenu)
  add("cats", catsMenu)

  return Array.from(bySlug.values())
}

export const CATEGORY_LANDING_PAGES: CategoryLandingPage[] = buildCategoryLandingPages()

export const findCategoryLandingPage = (slug: string): CategoryLandingPage | undefined =>
  CATEGORY_LANDING_PAGES.find((c) => c.slug === slug)

/**
 * ============================================================
 * SUBCATEGORY LANDING REGISTRY — /category/[slug]/[item]
 * ============================================================
 *
 * One page per leaf mega-menu link ("Puppy Food", "Dry Food", "Chew Toys",
 * ...), nested under its parent category page rather than flattened, because
 * item names repeat across DIFFERENT categories and even different pets
 * ("Dry Food" is an item under both "Dog Food" and "Cat Food"; several treat
 * names are copied verbatim between "Dog Treats & Chews" and "Cat Treats").
 * The parent category slug is what keeps those apart — /category/dog-food/
 * dry-food and /category/cat-food/dry-food are different URLs — so this is
 * built per CategoryLandingPage rather than once over the flat item list.
 *
 * The two categories CategoryLandingPage already merges across pets ("Bowls
 * & Feeders", "Pet Fashion") can ALSO have the same item slug survive for
 * both pets within that one category (e.g. "Water Fountain" is spelled
 * identically in the dog and cat versions of Bowls & Feeders) — that merges
 * into one subcategory page too, same rule, one level down.
 */

export interface SubcategoryLandingPage {
  categorySlug: string
  categoryName: string
  slug: string
  name: string
  pets: { pet: "dogs" | "cats"; item: TaxonomyItem }[]
}

const buildSubcategoryLandingPages = (): SubcategoryLandingPage[] => {
  const pages: SubcategoryLandingPage[] = []

  for (const categoryEntry of CATEGORY_LANDING_PAGES) {
    const bySlug = new Map<string, SubcategoryLandingPage>()

    for (const { pet, category } of categoryEntry.pets) {
      for (const item of category.items) {
        const existing = bySlug.get(item.slug)
        if (existing) {
          existing.pets.push({ pet, item })
        } else {
          bySlug.set(item.slug, {
            categorySlug: categoryEntry.slug,
            categoryName: categoryEntry.name,
            slug: item.slug,
            name: item.name,
            pets: [{ pet, item }],
          })
        }
      }
    }

    pages.push(...bySlug.values())
  }

  return pages
}

export const SUBCATEGORY_LANDING_PAGES: SubcategoryLandingPage[] = buildSubcategoryLandingPages()

export const findSubcategoryLandingPage = (
  categorySlug: string,
  itemSlug: string,
): SubcategoryLandingPage | undefined =>
  SUBCATEGORY_LANDING_PAGES.find((p) => p.categorySlug === categorySlug && p.slug === itemSlug)

/** Every OTHER item in the same parent category — used for sibling links on a subcategory page. */
export const siblingSubcategories = (page: SubcategoryLandingPage): SubcategoryLandingPage[] =>
  SUBCATEGORY_LANDING_PAGES.filter(
    (p) => p.categorySlug === page.categorySlug && p.slug !== page.slug,
  )

/** First occurrence wins — used where the same item slug can arrive twice (once per pet) from a merged category. */
export const dedupeBySlug = <T extends { slug: string }>(items: T[]): T[] => {
  const seen = new Set<string>()
  return items.filter((item) => {
    if (seen.has(item.slug)) return false
    seen.add(item.slug)
    return true
  })
}

