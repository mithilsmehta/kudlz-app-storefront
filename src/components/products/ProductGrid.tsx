import { Product } from "@/lib/api"
import type { PetType } from "@/lib/productFacets"
import ProductCard from "@/components/ProductCard"

export default function ProductGrid({
  products,
  onQuickView,
  variant = "default",
  columns = 4,
  compact = false,
  pet,
}: {
  products: Product[]
  onQuickView: (product: Product) => void
  /** Passed straight through to ProductCard — see its `variant`. */
  variant?: "default" | "search" | "reference"
  /** Cards per row at the widest breakpoint. 5 on search, 6 on the homepage. */
  columns?: 4 | 5 | 6
  compact?: boolean
  /** The one pet this listing is for, if any — see ProductCard's `pet`. */
  pet?: PetType | null
}) {
  return (
    <ul
      className={`${variant === "reference" ? "zip-product-grid grid-cards store-grid" : ""}
        grid
        grid-cols-2

        ${compact ? "gap-x-2 gap-y-3" : "gap-x-3 gap-y-5"}

        transition-opacity
        duration-200

        ${compact ? "sm:gap-x-3 sm:gap-y-4" : "sm:gap-x-4 sm:gap-y-6"}

        md:grid-cols-3
        ${compact ? "md:gap-x-4 md:gap-y-5" : "md:gap-x-5 md:gap-y-7"}

        ${compact ? "xl:gap-x-3 xl:gap-y-4" : "xl:gap-x-4 xl:gap-y-7"}
      ${
        columns === 6
          ? "lg:grid-cols-4 xl:grid-cols-6 xl:gap-x-3.5"
          : columns === 5
            ? "xl:grid-cols-5"
            : "xl:grid-cols-4"
      }
      `}
    >
      {products.map((product, index) => (
        <li key={product.id} className={variant === "reference" ? "cell min-w-0" : "min-w-0"} style={variant === "reference" ? { animationDelay: `${index * 35}ms` } : undefined}>
          <ProductCard
            product={product}
            onQuickView={onQuickView}
            variant={variant}
            compact={compact}
            pet={pet}
            priorityImage={index < 4}
          />
        </li>
      ))}
    </ul>
  )
}
