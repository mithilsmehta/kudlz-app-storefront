import type { Metadata } from "next"
import { Suspense } from "react"

import Spinner from "@/components/Spinner"
import SearchResults from "./SearchResults"

/**
 * Search results.
 *
 * Search used to render as /products?q=, i.e. the full listing page with a
 * filter applied. That still works — nothing that links there is broken — but it
 * answers a browsing question with a browsing page: a sidebar of every facet in
 * the catalogue, above results the shopper asked for by name. This route answers
 * the question that was actually asked, and hands off to /products when somebody
 * wants to filter rather than search.
 *
 * `useSearchParams` in the client component below requires a Suspense boundary,
 * hence the split — the same shape the other query-driven routes use.
 */

export const metadata: Metadata = {
  title: "Search",
  description: "Search food, treats, toys and care essentials at KUDLZ.",
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center bg-kudlz-bg">
          <Spinner className="h-8 w-8 text-kudlz-primary" label="Loading search" />
        </div>
      }
    >
      <SearchResults />
    </Suspense>
  )
}
