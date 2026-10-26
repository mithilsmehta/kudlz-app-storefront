import { CardSkeleton, LISTING_GRID } from "@/components/category/listingGrid"

export default function CategoryLoading() {
  return (
    <div className="bg-[var(--kudlz-bg)] pb-4" aria-busy="true" aria-label="Loading category">
      <div className="kudlz-container pt-5">
        <div className="h-4 w-48 animate-pulse rounded bg-[#f2f3f8]" />
      </div>
      <section className="mt-5 border-b border-[#f2f3f8] bg-[#f2f3f8] py-8 md:py-10">
        <div className="kudlz-container">
          <div className="h-10 w-64 max-w-full animate-pulse rounded bg-[#f2f3f8]" />
          <div className="mt-4 h-4 w-full max-w-xl animate-pulse rounded bg-[#f2f3f8]" />
          <div className="mt-6 flex gap-3">
            <div className="h-10 w-28 animate-pulse rounded-full bg-[#f2f3f8]" />
            <div className="h-10 w-36 animate-pulse rounded-full bg-[#f2f3f8]" />
          </div>
        </div>
      </section>
      <section className="kudlz-container kudlz-section">
        <div className={LISTING_GRID}>
          {Array.from({ length: 8 }, (_, index) => <CardSkeleton key={index} />)}
        </div>
      </section>
    </div>
  )
}
