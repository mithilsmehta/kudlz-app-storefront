"use client"

/**
 * The phone's search field, as rendered once by the root layout.
 *
 * WHY THIS WRAPPER EXISTS
 *
 * The layout's `md:hidden` header is the only search field on a phone, so on
 * /search it has to show the query the results below it are for — otherwise the
 * shopper searches "royal canin", lands on the results, and the field above them
 * is empty, which reads as "the search did not take".
 *
 * That means reading `?q=` from the URL, which means `useSearchParams`, which
 * Next requires to sit under a Suspense boundary. Putting it in its own
 * component rather than in SearchBox keeps that requirement off SearchBox's
 * other users. TopNav renders this wrapper too, so the desktop field also keeps
 * the query after a refresh of /search (QA KQA-10).
 *
 * The pathname check matters. Seeding from `?q=` everywhere would put a stale
 * term in the field after navigating from a search result to, say, a product
 * page that happens to carry its own `q` parameter.
 */

import { usePathname, useSearchParams } from "next/navigation"

import SearchBox from "@/components/search/SearchBox"

export default function MobileSearchBar({
  placeholder,
  className,
}: {
  placeholder: string
  className?: string
}) {
  const pathname = usePathname()
  const params = useSearchParams()

  const query = pathname === "/search" ? (params.get("q") ?? "") : ""

  /*
   * `key` as well as `initialQuery`: SearchBox keeps the typed value in its own
   * state, and remounting on a route change is what clears a half-typed term
   * when the shopper navigates away from /search.
   */
  return (
    <SearchBox
      key={pathname === "/search" ? "search" : "other"}
      placeholder={placeholder}
      className={className}
      initialQuery={query}
    />
  )
}
