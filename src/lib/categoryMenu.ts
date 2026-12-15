/**
 * ============================================================
 * THE MEGA MENU, BUILT FROM MEDUSA'S CATEGORY TREE
 * ============================================================
 *
 * The preferred source for the Dogs and Cats dropdowns in TopNav, ahead of the
 * hardcoded taxonomy in lib/taxonomy.ts.
 *
 * WHY IT HAD TO CHANGE. The dropdown used to be lib/taxonomy.ts — a
 * transcription of a supplier spreadsheet — pruned against
 * `metadata.subcategory` counts. Two things followed from that, and both were
 * reported as bugs. A category created in Medusa Admin could never appear,
 * however many products were filed under it, because it was not in the
 * spreadsheet. And a product added through the admin counted towards nothing,
 * because the Organize panel writes a category relation and not the metadata
 * those counts were keyed on. "Puppy Food" and "Raw and frozen food" were
 * invisible for the first reason and would have counted zero for the second.
 *
 * WHAT MAPS TO WHAT. Medusa's tree is three levels in places (Dogs › Dog Food
 * › Puppy Food) and two in others (Dog Dry Food › Adult), so the shape is
 * decided per department rather than assumed:
 *
 *   - a department with grandchildren contributes one COLUMN per child, with
 *     that child's children as the column's items;
 *   - a department with only children is itself the column, its children the
 *     items;
 *   - a childless department becomes a one-item column, so it stays reachable.
 *
 * NO PRUNING IS APPLIED AFTERWARDS. The backend's /store/catalog/menu already
 * returns only categories with products in this sales channel, so every entry
 * leads somewhere.
 */

import type { MenuCategory } from "@/lib/api"
import type { TaxonomyCategory, TaxonomyItem } from "@/lib/taxonomy"

const DEPARTMENT_DOG = /\bdogs?\b/i
const DEPARTMENT_CAT = /\bcats?\b/i

/**
 * A department naming neither species — "Pet Fashion" — belongs to BOTH menus
 * rather than to neither, so its products stay reachable from either
 * dropdown. Word boundaries keep "Aquatics" from reading as a cat department.
 */
const departmentServesPet = (name: string, pet: "dogs" | "cats"): boolean => {
  const isDog = DEPARTMENT_DOG.test(name)
  const isCat = DEPARTMENT_CAT.test(name)
  if (!isDog && !isCat) return true
  return pet === "dogs" ? isDog : isCat
}

/**
 * @param categories  the channel-scoped, already-pruned tree from
 *                    /store/catalog/menu. Undefined (an older backend, or a
 *                    failed request) returns undefined, which is the caller's
 *                    cue to keep using the hardcoded menu.
 * @param extraColumns columns to append unchanged — Popular Brands and Shop by
 *                    Breed, which filter on brand and breed rather than on
 *                    categories, so the tree has nothing to say about them.
 */
export function categoryMegaMenu(
  categories: MenuCategory[] | undefined,
  pet: "dogs" | "cats",
  extraColumns: TaxonomyCategory[] = [],
): TaxonomyCategory[] | undefined {
  if (!categories || categories.length === 0) return undefined

  const byParent = new Map<string | null, MenuCategory[]>()
  for (const category of categories) {
    const key = category.parent_category_id
    const list = byParent.get(key)
    if (list) list.push(category)
    else byParent.set(key, [category])
  }

  // Rank is the admin's own drag-to-reorder; name is the tiebreaker so the
  // menu never shuffles between requests when ranks are equal or unset.
  const childrenOf = (id: string | null): MenuCategory[] =>
    [...(byParent.get(id) ?? [])].sort(
      (a, b) => a.rank - b.rank || a.name.localeCompare(b.name),
    )

  const toItem = (category: MenuCategory): TaxonomyItem => ({
    name: category.name,
    slug: category.handle,
    /* Every live node — at any depth — gets its own indexable page at
       /category/<handle>; see lib/liveCategoryPages.ts. The handle is
       already a single, globally-unique, pre-namespaced string, so this
       never collides the way a bare taxonomy item slug could. */
    href: `/category/${encodeURIComponent(category.handle)}?pet=${pet}`,
  })

  const toColumn = (category: MenuCategory): TaxonomyCategory => {
    const children = childrenOf(category.id)
    return {
      category: category.name,
      slug: category.handle,
      /* A column with no children still links to itself, rather than
         rendering as a heading with nothing under it. */
      items: children.length > 0 ? children.map(toItem) : [toItem(category)],
    }
  }

  const columns: TaxonomyCategory[] = []

  for (const department of childrenOf(null)) {
    if (!departmentServesPet(department.name, pet)) continue

    const children = childrenOf(department.id)
    const hasGrandchildren = children.some(
      (child) => childrenOf(child.id).length > 0,
    )

    if (children.length === 0 || !hasGrandchildren) {
      columns.push(toColumn(department))
    } else {
      /* A species-neutral department ("Pet Fashion") holds Dogs Fashion and
         Cats Fashion side by side; each belongs in its own pet's menu only. */
      columns.push(
        ...children
          .filter((child) => departmentServesPet(child.name, pet))
          .map(toColumn),
      )
    }
  }

  // Fashion is not offered in the primary mega menu.
  const shown = columns.filter((column) => !/fashion/i.test(column.category))
  if (shown.length === 0) return undefined

  return [...shown, ...extraColumns]
}
