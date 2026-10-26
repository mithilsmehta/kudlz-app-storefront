/**
 * ============================================================
 * THE MEDUSA CATEGORY TREE, AS THE STOREFRONT USES IT
 * ============================================================
 *
 * Turns the flat rows from getCategoryTree() into the nested, counted,
 * pet-scoped structure the /products filter renders — and provides the lookup
 * that decides whether a product belongs under a selected category.
 *
 * WHY THIS REPLACED A HARDCODED LIST. The filter sidebar used to build its
 * "Dog Categories" group out of lib/taxonomy.ts, a transcription of a supplier
 * spreadsheet, and counted it against `metadata.subcategory`. A subcategory
 * created in Medusa Admin therefore could not appear in the storefront at all,
 * however many products were filed under it — which is exactly how "Puppy
 * Food" and "Raw and frozen food" ended up invisible while looking perfectly
 * correct in the admin. Everything here derives from the live tree instead, so
 * creating a category in the admin and filing a product under it is the whole
 * procedure; no code change, no metadata to remember.
 *
 * lib/taxonomy.ts is untouched and still drives the mega menu.
 */

import { CategoryRow, Product } from "@/lib/api"
import { getPetTypes, PetType } from "@/lib/productFacets"

export interface CategoryNode {
  id: string
  name: string
  handle: string
  /** Depth from the top: 0 for a department, 1 for a category, 2 for a leaf. */
  depth: number
  children: CategoryNode[]
  /**
   * Distinct products in this category OR anywhere below it. A department's
   * count is therefore the size of the whole department, not the handful of
   * products filed directly against the department row.
   */
  count: number
  /** Which pet departments this branch belongs to. See petsForRoot(). */
  pets: PetType[]
}

/**
 * Word-boundary matching, not `includes`. "Cats" must match the Cats tree
 * without "Aquatics" or a future "Catnip" department matching it too.
 */
const DOG_NAME = /\bdogs?\b/i
const CAT_NAME = /\bcats?\b/i

/**
 * Which pets a top-level tree serves.
 *
 * Two signals, unioned, because neither alone covers the catalogue:
 *
 *   - THE NAME. "Dogs", "Dog Treats", "Cat Food" say so outright, and this is
 *     the only signal that works for a category whose products were added by
 *     hand in the admin and carry no metadata at all.
 *   - THE PRODUCTS' OWN `metadata.petType`. This is what files "Pet Fashion" —
 *     a name that names no species — under both departments, because its
 *     products are tagged for both.
 *
 * A tree that matches neither is returned as serving BOTH rather than
 * neither, so an unrecognised department is over-shown rather than hidden.
 * Hiding it would look identical to the products having failed to import.
 */
const petsForRoot = (root: CategoryNode, productsInRoot: Product[]): PetType[] => {
  const pets = new Set<PetType>()

  if (DOG_NAME.test(root.name)) pets.add("dogs")
  if (CAT_NAME.test(root.name)) pets.add("cats")

  for (const product of productsInRoot) {
    for (const pet of getPetTypes(product)) pets.add(pet)
  }

  if (pets.size === 0) return ["dogs", "cats"]
  return [...pets]
}

export interface CategoryTree {
  /** Departments, deepest structure intact, empty branches already removed. */
  roots: CategoryNode[]
  /** Every node by handle, for resolving a URL filter back to a subtree. */
  byHandle: Map<string, CategoryNode>
  /**
   * Category handle → every category id at or below it. This is what a
   * product is tested against: selecting "Dog Food" has to match a product
   * filed only under its "Puppy Food" child.
   */
  subtreeIds: Map<string, Set<string>>
}

export const EMPTY_CATEGORY_TREE: CategoryTree = {
  roots: [],
  byHandle: new Map(),
  subtreeIds: new Map(),
}

/**
 * Assemble the tree and count `products` against it.
 *
 * COUNTING IS PER DISTINCT PRODUCT, not per assignment, and that detail is
 * load-bearing. Medusa's `product.categories` lists the categories a product
 * was explicitly assigned to — and the two halves of this catalogue disagree
 * about what that means. The imported catalogue assigns BOTH the parent and
 * the leaf ("Pet Fashion" and "T-Shirts"); a product added by hand in the
 * admin is usually assigned the leaf alone. Naively summing each node's own
 * assignments up the tree would count the first kind twice and the second kind
 * once. So each product contributes its assigned categories AND all of their
 * ancestors to a set, and the set is what increments the counters.
 */
export const buildCategoryTree = (
  rows: CategoryRow[],
  products: Product[],
): CategoryTree => {
  const nodes = new Map<string, CategoryNode>()
  for (const row of rows) {
    if (!row?.id || !row.handle) continue
    nodes.set(row.id, {
      id: row.id,
      name: row.name,
      handle: row.handle,
      depth: 0,
      children: [],
      count: 0,
      pets: [],
    })
  }

  const parentOf = new Map<string, string | null>()
  for (const row of rows) {
    if (!nodes.has(row.id)) continue
    const parentId = row.parent_category_id ?? null
    parentOf.set(row.id, nodes.has(parentId ?? "") ? parentId : null)
  }

  const roots: CategoryNode[] = []
  for (const [id, node] of nodes) {
    const parentId = parentOf.get(id) ?? null
    if (parentId) nodes.get(parentId)!.children.push(node)
    else roots.push(node)
  }

  // Rank is what the admin's drag-to-reorder writes; name is the tiebreaker so
  // the sidebar never shuffles between loads when ranks are equal or unset.
  const rankOf = new Map(rows.map((r) => [r.id, r.rank ?? 0]))
  const sortNodes = (list: CategoryNode[], depth: number) => {
    list.sort(
      (a, b) =>
        (rankOf.get(a.id) ?? 0) - (rankOf.get(b.id) ?? 0) ||
        a.name.localeCompare(b.name),
    )
    for (const node of list) {
      node.depth = depth
      sortNodes(node.children, depth + 1)
    }
  }
  sortNodes(roots, 0)

  const ancestorsOf = (id: string): string[] => {
    const chain: string[] = []
    let current = parentOf.get(id) ?? null
    while (current && nodes.has(current)) {
      chain.push(current)
      current = parentOf.get(current) ?? null
    }
    return chain
  }

  // Counting, plus the per-root product lists petsForRoot needs.
  const productsByRoot = new Map<string, Product[]>()
  for (const product of products) {
    const touched = new Set<string>()
    for (const assigned of product.categories ?? []) {
      if (!nodes.has(assigned.id)) continue
      touched.add(assigned.id)
      for (const ancestor of ancestorsOf(assigned.id)) touched.add(ancestor)
    }
    for (const id of touched) {
      nodes.get(id)!.count += 1
    }
    for (const root of roots) {
      if (touched.has(root.id)) {
        const list = productsByRoot.get(root.id)
        if (list) list.push(product)
        else productsByRoot.set(root.id, [product])
      }
    }
  }

  /*
   * Empty branches are dropped here rather than hidden in the component.
   *
   * This is also what keeps the OTHER storefront's departments out of this
   * one. Medusa does not scope /store/product-categories by publishable key,
   * so CHARWAHA's Aquatics and Poultry trees arrive in this response; they
   * have no products in this sales channel, so they count zero and fall away —
   * no name list to keep in step when a third storefront is added.
   */
  const prune = (list: CategoryNode[]): CategoryNode[] =>
    list
      .filter((node) => node.count > 0)
      .map((node) => ({ ...node, children: prune(node.children) }))

  const prunedRoots = prune(roots)

  for (const root of prunedRoots) {
    root.pets = petsForRoot(root, productsByRoot.get(root.id) ?? [])
  }

  const byHandle = new Map<string, CategoryNode>()
  const subtreeIds = new Map<string, Set<string>>()

  const index = (node: CategoryNode): Set<string> => {
    byHandle.set(node.handle, node)
    const ids = new Set<string>([node.id])
    for (const child of node.children) {
      for (const id of index(child)) ids.add(id)
    }
    subtreeIds.set(node.handle, ids)
    return ids
  }
  for (const root of prunedRoots) index(root)

  return { roots: prunedRoots, byHandle, subtreeIds }
}

/**
 * The departments to show for the current Pet Type selection.
 *
 * No pet selected means no opinion, so every department is shown rather than
 * none — the sidebar's job at that point is to let somebody pick one.
 */
export const rootsForPets = (
  tree: CategoryTree,
  pets: PetType[],
): CategoryNode[] => {
  if (pets.length === 0) return tree.roots
  return tree.roots.filter((root) => root.pets.some((p) => pets.includes(p)))
}

/**
 * Does the product sit under ANY of the selected categories?
 *
 * Selections are OR-ed, matching how every other facet in this sidebar
 * behaves, and each one matches its whole subtree — ticking "Dog Food" keeps
 * the products filed only under "Puppy Food".
 *
 * A handle the tree does not know (a stale link, a category deleted since) is
 * skipped rather than matching nothing, so one dead handle in a shared URL
 * cannot empty a listing that other selections should still fill.
 */
export const matchesCategoryFilter = (
  product: Product,
  handles: string[],
  tree: CategoryTree,
): boolean => {
  if (handles.length === 0) return true
  const assigned = product.categories ?? []
  if (assigned.length === 0) return false

  for (const handle of handles) {
    const ids = tree.subtreeIds.get(handle)
    if (!ids) continue
    if (assigned.some((category) => ids.has(category.id))) return true
  }
  return false
}

/** Display label for a selected handle, for the filter chips. */
export const categoryLabel = (tree: CategoryTree, handle: string): string =>
  tree.byHandle.get(handle)?.name ?? handle
