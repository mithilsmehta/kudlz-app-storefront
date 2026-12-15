import { SearchX } from "@/components/icons"
import { usePageCopy } from "@/lib/useSiteContent"
import SuggestProductButton from "@/components/product-suggestion/SuggestProductButton"

export default function EmptyState({
  onClearFilters,
  searchTerm,
}: {
  onClearFilters: () => void
  /** The listing's search box text; pre-fills the suggestion form. */
  searchTerm?: string
}) {
  const t = usePageCopy("shop")
  return (
    <div
      className="
        flex
        min-h-[360px]
        flex-col
        items-center
        justify-center

        px-6
        py-16

        text-center
      "
    >
      <div
        className="
          flex
          h-16
          w-16
          items-center
          justify-center

          rounded-full

          bg-[#f2f3f8]
        "
      >
        <SearchX
          className="
            h-7
            w-7

            text-[#8384af]
          "
          aria-hidden="true"
        />
      </div>

      <p
        className="
          mt-5

          font-display
          text-[22px]
          font-semibold

          text-kudlz-primary
        "
      >
        {t("shop.list.none-found", "No products found")}
      </p>

      <p
        className="
          mt-2
          max-w-[300px]

          text-[12px]
          leading-5

          text-[#7576a6]
        "
      >
        {t("shop.list.none-found-line", "Try adjusting your filters or search term to discover more products.")}
      </p>

      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onClearFilters}
          className="
            min-h-[40px]

            rounded-[10px]

            bg-kudlz-primary

            px-5
            py-2.5

            text-[12px]
            font-semibold

            text-white

            transition-colors

            hover:bg-kudlz-dark
          "
        >
          {t("shop.list.clear-all-filters", "Clear All Filters")}
        </button>
        <SuggestProductButton source="products_page" searchTerm={searchTerm} />
      </div>
    </div>
  )
}
