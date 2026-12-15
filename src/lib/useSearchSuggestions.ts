"use client"

/**
 * The data half of the search box: debounce, request, cancel, transform.
 *
 * Kept apart from the component so the desktop navbar, the mobile header and
 * the /search page all drive one implementation — the alternative is three
 * copies of the debounce that drift.
 *
 * THREE THINGS THIS HAS TO GET RIGHT, none of which are about rendering:
 *
 *   NO REQUEST PER KEYSTROKE. A 250ms debounce means typing "royal canin" is
 *   one request, not eleven. The timer is cleared on every change, so the call
 *   only happens once somebody pauses.
 *
 *   NO STALE RESPONSE WINNING. Each new request aborts the one before it. A
 *   slow answer for "roy" that lands after "royal canin" has already resolved
 *   would otherwise replace good results with worse ones — the classic
 *   autocomplete race. AbortController makes that impossible rather than
 *   unlikely.
 *
 *   AN ABORT IS NOT AN ERROR. It is the normal outcome of typing another
 *   character, so it must not set the error state or the dropdown would flash a
 *   failure on every word.
 */

import { useCallback, useEffect, useRef, useState } from "react"

import {
  getCatalogVocabulary,
  searchProducts,
  type CatalogVocabulary,
  type Product,
} from "@/lib/api"
import { buildSuggestions, type SuggestionGroups } from "@/lib/searchSuggestions"

/** Below this many characters a query is too vague to be worth a request. */
export const MIN_QUERY_LENGTH = 2

const DEBOUNCE_MS = 250

const EMPTY: SuggestionGroups = { products: [], facets: [], flat: [] }

export interface SearchSuggestionsState {
  suggestions: SuggestionGroups
  /** Total matches the backend reports, which can exceed the rows shown. */
  count: number
  isLoading: boolean
  error: string | null
  /** True once a response for the current query has been applied. */
  hasSearched: boolean
}

export function useSearchSuggestions(query: string): SearchSuggestionsState {
  const [state, setState] = useState<SearchSuggestionsState>({
    suggestions: EMPTY,
    count: 0,
    isLoading: false,
    error: null,
    hasSearched: false,
  })

  const abortRef = useRef<AbortController | null>(null)

  /*
   * The catalogue's brand/category vocabulary, which the facet rows are matched
   * against. Requested once the shopper types — getCatalogVocabulary memoises the promise, so
   * every SearchBox on the page shares a single fetch — and held in a ref
   * because it is read inside the debounced effect without being a reason to
   * re-run it.
   */
  const vocabularyRef = useRef<CatalogVocabulary>({ brands: [], categories: [] })
  const [vocabularyVersion, setVocabularyVersion] = useState(0)

  /* Only once the shopper starts typing: the header search box is on every page. */
  const typing = query.trim().length > 0

  useEffect(() => {
    if (!typing) return
    let live = true

    getCatalogVocabulary().then((next) => {
      if (!live) return
      vocabularyRef.current = next
      /* Re-runs the effect below so a query typed before this landed still
         gets its brand rows, rather than waiting for the next keystroke. */
      setVocabularyVersion((v) => v + 1)
    })

    return () => {
      live = false
    }
  }, [typing])

  /* Cancel whatever is in flight when the box closes or the page unmounts. */
  const cancel = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
  }, [])

  useEffect(() => {
    const trimmed = query.trim()

    if (trimmed.length < MIN_QUERY_LENGTH) {
      cancel()
      setState({
        suggestions: EMPTY,
        count: 0,
        isLoading: false,
        error: null,
        hasSearched: false,
      })
      return
    }

    /*
     * The spinner goes up immediately, before the debounce elapses, because the
     * shopper has typed something and the box should acknowledge it rather than
     * sitting on stale rows for a quarter of a second.
     */
    setState((prev) => ({ ...prev, isLoading: true, error: null }))

    const timer = setTimeout(() => {
      abortRef.current?.abort()

      const controller = new AbortController()
      abortRef.current = controller

      /*
       * hydrate: false — the dropdown renders term suggestions, never prices,
       * so it takes the index's text and skips the second request that would
       * fetch variants and calculated prices it has no use for.
       */
      searchProducts(trimmed, {
        limit: 24,
        signal: controller.signal,
        hydrate: false,
      })
        .then(({ products, count }: { products: Product[]; count: number }) => {
          if (controller.signal.aborted) return

          setState({
            suggestions: buildSuggestions(products, trimmed, vocabularyRef.current),
            count,
            isLoading: false,
            error: null,
            hasSearched: true,
          })
        })
        .catch((e: unknown) => {
          /* Superseded by a newer keystroke — the expected path, not a failure. */
          if (controller.signal.aborted) return
          if (e instanceof DOMException && e.name === "AbortError") return

          setState({
            suggestions: EMPTY,
            count: 0,
            isLoading: false,
            error: "Could not load suggestions. Press Enter to search anyway.",
            hasSearched: true,
          })
        })
    }, DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [query, cancel, vocabularyVersion])

  useEffect(() => cancel, [cancel])

  return state
}
