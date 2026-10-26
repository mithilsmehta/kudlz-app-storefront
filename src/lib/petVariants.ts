/**
 * A few fashion products are one product for BOTH pets — one size cut for a
 * dog, another for a cat, each with its own photo (backend
 * src/scripts/tag-dual-species-variants.ts tags them: `variant.metadata.pet_type`
 * and `pet_image_url`). Shown as-is under Cats, such a product leads with the
 * dog's photo and offers the dog's size.
 *
 * productForPet() returns the product as one pet sees it: only that pet's
 * sizes, and its photo first with the other pet's photo left out. Price and
 * quick-add follow automatically, since both read the first variant. Products
 * without tagged variants — almost all of them — come back unchanged.
 */

import type { Product, ProductVariant } from "@/lib/api"
import type { PetType } from "@/lib/productFacets"

export const parsePet = (value: unknown): PetType | null =>
  value === "dogs" || value === "cats" ? value : null

const variantPet = (variant: ProductVariant): PetType | null => parsePet(variant.metadata?.pet_type)

const variantImage = (variant: ProductVariant): string | null => {
  const url = variant.metadata?.pet_image_url
  return typeof url === "string" && url ? url : null
}

export function productForPet(product: Product, pet: PetType | null | undefined): Product {
  if (!pet) return product
  const variants = product.variants ?? []
  if (!variants.some(variantPet)) return product

  // Untagged sizes fit either pet, so they stay.
  const mine = variants.filter((v) => {
    const p = variantPet(v)
    return !p || p === pet
  })
  if (!mine.length) return product

  const ownImages = new Set(mine.map(variantImage).filter((u): u is string => Boolean(u)))
  const otherImages = new Set(
    variants.filter((v) => !mine.includes(v)).map(variantImage).filter((u): u is string => Boolean(u))
  )
  const images = (product.images ?? []).filter((i) => !otherImages.has(i.url))
  images.sort((a, b) => Number(ownImages.has(b.url)) - Number(ownImages.has(a.url)))
  const lead = [...ownImages][0]

  return {
    ...product,
    variants: mine,
    images,
    thumbnail: lead ?? images[0]?.url ?? product.thumbnail,
  }
}

/**
 * A product link that keeps the pet, so its page opens on the same sizes. Only
 * products with per-pet sizes carry it; every other link stays as it was.
 */
export const productHref = (product: Product, pet?: PetType | null) => {
  const href = `/product/${product.handle || product.id}`
  return pet && (product.variants ?? []).some(variantPet) ? `${href}?pet=${pet}` : href
}
