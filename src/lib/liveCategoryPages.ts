/** Live category pages resolved from the same channel-scoped menu as nav. */

import {
  getCategoryTree,
  getMenuCounts,
  getProductsInCategories,
  type CategoryRow,
  type MenuCategory,
  type Product,
} from "@/lib/api"
import type { CategoryNode } from "@/lib/categoryTree"
import { slugify } from "@/lib/slugify"
import { getPetTypes, type PetType } from "@/lib/productFacets"

export interface LiveCategoryPage {
  node: CategoryNode
  ancestors: CategoryNode[]
  products: Product[]
  /**
   * False when the handle is a real Medusa category that the channel-scoped menu has pruned (no
   * published products in this sales channel right now). The page still renders — with its
   * "nothing stocked" state — so a saved link never turns into a 404 when stock moves.
   */
  inMenu: boolean
}

const loadCategoryRows = async (): Promise<MenuCategory[]> => {
  const menu = await getMenuCounts()
  if (menu?.categories?.length) return menu.categories
  return (await getCategoryTree()).map((row: CategoryRow) => ({
    ...row,
    parent_category_id: row.parent_category_id ?? null,
    rank: row.rank ?? 0,
    count: 0,
  }))
}

/**
 * The whole category tree, unpruned. The menu above hides categories with no products in this
 * channel (right for navigation, wrong for URL resolution: a handle is permanent, stock is not).
 */
const loadAllCategoryRows = async (): Promise<MenuCategory[]> =>
  (await getCategoryTree()).map((row: CategoryRow) => ({
    ...row,
    parent_category_id: row.parent_category_id ?? null,
    rank: row.rank ?? 0,
    count: 0,
  }))

const makeTree = (rows: MenuCategory[]) => {
  const nodes = new Map<string, CategoryNode>()
  const rankById = new Map(rows.map((row) => [row.id, row.rank]))
  for (const row of rows) {
    nodes.set(row.id, {
      id: row.id,
      name: row.name,
      handle: row.handle,
      depth: 0,
      children: [],
      count: row.count,
      pets: [],
    })
  }

  const roots: CategoryNode[] = []
  for (const row of rows) {
    const node = nodes.get(row.id)!
    const parent = row.parent_category_id ? nodes.get(row.parent_category_id) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }

  const rootOf = new Map<string, string>()
  const sortAndMark = (list: CategoryNode[], depth: number, rootId?: string) => {
    list.sort((a, b) =>
      (rankById.get(a.id) ?? 0) - (rankById.get(b.id) ?? 0) || a.name.localeCompare(b.name),
    )
    for (const node of list) {
      node.depth = depth
      if (rootId) rootOf.set(node.id, rootId)
      else rootOf.set(node.id, node.id)
      sortAndMark(node.children, depth + 1, rootId ?? node.id)
    }
  }
  sortAndMark(roots, 0)

  for (const root of roots) {
    if (/\bdogs?\b/i.test(root.name)) root.pets = ["dogs"]
    else if (/\bcats?\b/i.test(root.name)) root.pets = ["cats"]
    else root.pets = ["dogs", "cats"]
  }

  const find = (handle: string) => {
    const ancestors: CategoryNode[] = []
    let found: CategoryNode | undefined
    const visit = (list: CategoryNode[], trail: CategoryNode[]): boolean => {
      for (const node of list) {
        if (node.handle === handle) {
          found = node
          ancestors.push(...trail)
          return true
        }
        if (visit(node.children, [...trail, node])) return true
      }
      return false
    }
    visit(roots, [])
    return found ? { node: found, ancestors } : null
  }

  return { roots, rootOf, find }
}

const categoryIdsUnder = (node: CategoryNode): string[] => {
  const ids = [node.id]
  for (const child of node.children) ids.push(...categoryIdsUnder(child))
  return ids
}

const petForNode = (node: CategoryNode, rootOf: Map<string, string>, roots: CategoryNode[]): PetType[] => {
  const rootId = rootOf.get(node.id)
  return roots.find((root) => root.id === rootId)?.pets ?? []
}

export async function resolveLiveCategory(
  handle: string,
  includeProducts = true,
): Promise<LiveCategoryPage | null> {
  /*
   * Resolve against the channel menu first (it carries the product counts), then against the
   * full tree. A category's handle is permanent; whether the channel currently stocks anything
   * under it is not, and must not decide between a working page and "page does not exist".
   */
  let inMenu = true
  let tree = makeTree(await loadCategoryRows())
  let match = tree.find(handle)
  if (!match) {
    inMenu = false
    tree = makeTree(await loadAllCategoryRows())
    match = tree.find(handle)
  }
  if (!match) return null

  const pets = petForNode(match.node, tree.rootOf, tree.roots)
  const products = includeProducts
    ? await getProductsInCategories(categoryIdsUnder(match.node))
    : []

  return {
    node: { ...match.node, pets },
    ancestors: match.ancestors,
    products,
    inMenu,
  }
}

/** Targeted product lookup for the legacy taxonomy routes (category labels). */
export async function loadTaxonomyCategoryProducts(
  itemSlugs: string[],
  pet: PetType,
): Promise<Product[]> {
  const wanted = new Set(itemSlugs)
  if (!wanted.size) return []
  const rows = await loadCategoryRows()
  const tree = makeTree(rows)
  const ids: string[] = []

  const visit = (node: CategoryNode) => {
    if (wanted.has(slugify(node.name))) ids.push(...categoryIdsUnder(node))
    node.children.forEach(visit)
  }
  for (const root of tree.roots) {
    if (root.pets.includes(pet)) visit(root)
  }

  // A root with no pet in its name serves both pets, so its products still
  // need narrowing to the pet this section is for.
  const products = await getProductsInCategories([...new Set(ids)])
  return products.filter((product) => isForPet(product, pet))
}

const isForPet = (product: Product, pet: PetType): boolean => {
  const declared = getPetTypes(product)
  if (declared.length) return declared.includes(pet)
  const names = (product.categories ?? []).map((category) => category.name)
  const dog = names.some((name) => /\bdogs?\b/i.test(name))
  const cat = names.some((name) => /\bcats?\b/i.test(name))
  return pet === "dogs" ? dog : cat
}

export const liveCategoryProducts = (page: LiveCategoryPage, pet?: PetType): Product[] =>
  pet ? page.products.filter((product) => isForPet(product, pet)) : page.products
