/** Shared product grid layout and loading placeholder for category listings. */
export const LISTING_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5"

export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="aspect-[1/1.5] animate-pulse rounded-[16px] border border-[#e5e6ee] bg-[#f2f3f8]"
    />
  )
}
