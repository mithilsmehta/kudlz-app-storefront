"use client"

/**
 * The search field and its suggestion dropdown.
 *
 * One component for every place search appears — the desktop navbar, the mobile
 * header and the /search page — so the behaviour below exists once rather than
 * three times. `variant` only changes the field's shape; the dropdown, the
 * keyboard handling and the data are identical everywhere.
 *
 * The data lives in useSearchSuggestions (debounce, cancellation, the request).
 * What is here is the interaction:
 *
 *   ↑/↓ walk the rows, Enter opens the highlighted one, or runs the search when
 *   nothing is highlighted. Escape closes without losing what was typed —
 *   clearing the query on Escape is the behaviour people hit by accident and
 *   then have to retype.
 *
 *   The active row is tracked by INDEX into `flat`, which is the rendered
 *   order, so ↓ never jumps between the two groups in a surprising order.
 *
 *   Selecting a row navigates; it does not submit. A product row opens that
 *   product, a brand or category row opens the filtered listing. Only Enter on
 *   no selection, and "View all results", go to /search.
 */

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"

import { Search, Tag, X } from "@/components/icons"
import ProductImage from "@/components/ProductImage"
import ProductSuggestionModal from "@/components/product-suggestion/ProductSuggestionModal"
import { SuggestProductTrigger } from "@/components/product-suggestion/SuggestProductButton"
import Spinner from "@/components/Spinner"
import { formatCurrency } from "@/lib/currency"
import { highlight, type Suggestion } from "@/lib/searchSuggestions"
import {
  MIN_QUERY_LENGTH,
  useSearchSuggestions,
} from "@/lib/useSearchSuggestions"
import { trackEvent } from "@/lib/recommendations"

/** Emboldens the run of text the shopper actually typed. */
function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlight(text, query).map((part, i) =>
        part.match ? (
          <mark key={i} className="bg-transparent font-bold text-[#7778a7]">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  )
}

export default function SearchBox({
  variant = "nav",
  placeholder = "Search for food, toys, treats...",
  initialQuery = "",
  autoFocus = false,
  className = "",
}: {
  /** "nav" is the compact pill; "page" is the larger field on /search. */
  variant?: "nav" | "page"
  placeholder?: string
  initialQuery?: string
  autoFocus?: boolean
  className?: string
}) {
  const router = useRouter()

  const [query, setQuery] = useState(initialQuery)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  /*
   * "Don't see your product?" — owned here, not inside the dropdown: the
   * modal is portalled, so clicking into it counts as an outside click and
   * closes the dropdown, which would unmount a modal living inside it.
   */
  const [suggestTerm, setSuggestTerm] = useState<string | null>(null)
  const closeSuggest = useCallback(() => setSuggestTerm(null), [])

  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const listId = useId()

  const { suggestions, isLoading, error, hasSearched } =
    useSearchSuggestions(open ? query : "")

  const rows = suggestions.flat

  /* A new result set invalidates whatever row was highlighted. */
  useEffect(() => {
    setActiveIndex(-1)
  }, [rows])

  /*
   * Keep the field in step when the page's own query changes underneath it —
   * /search re-rendering after a navigation, or the browser Back button.
   */
  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  /* "/" focuses the navbar field, as its hint says. Only the visible copy reacts:
     the phone header's field stays mounted (hidden) on desktop and vice versa. */
  useEffect(() => {
    if (variant !== "nav") return
    const onSlash = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.key !== "/" || target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      if (!inputRef.current?.offsetParent) return
      event.preventDefault()
      inputRef.current.focus()
    }
    document.addEventListener("keydown", onSlash)
    return () => document.removeEventListener("keydown", onSlash)
  }, [variant])

  /* Close on a click anywhere outside the box. */
  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("touchstart", onPointerDown)

    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("touchstart", onPointerDown)
    }
  }, [open])

  const runSearch = useCallback(
    (term: string) => {
      const trimmed = term.trim()
      if (!trimmed) return

      trackEvent("search_performed", { metadata: { query: trimmed } })

      setOpen(false)
      inputRef.current?.blur()
      router.push(`/search?q=${encodeURIComponent(trimmed)}`)
    },
    [router],
  )

  const select = useCallback(
    (suggestion: Suggestion) => {
      setOpen(false)
      inputRef.current?.blur()
      router.push(suggestion.href)
    },
    [router],
  )

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (activeIndex >= 0 && rows[activeIndex]) select(rows[activeIndex])
    else runSearch(query)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false)
      return
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!open || rows.length === 0) return
      event.preventDefault()

      setActiveIndex((prev) => {
        /* Wraps both ways, and -1 means "the field itself". */
        if (event.key === "ArrowDown")
          return prev + 1 >= rows.length ? 0 : prev + 1
        return prev - 1 < 0 ? rows.length - 1 : prev - 1
      })
    }
  }

  const clear = () => {
    setQuery("")
    setActiveIndex(-1)
    setOpen(false)
    inputRef.current?.focus()
  }

  const openSuggest = () => {
    setOpen(false)
    setSuggestTerm(query.trim())
  }

  const trimmed = query.trim()
  const tooShort = trimmed.length > 0 && trimmed.length < MIN_QUERY_LENGTH
  const showDropdown = open && trimmed.length > 0

  const noResults =
    hasSearched && !isLoading && !error && rows.length === 0 && !tooShort

  const fieldHeight = variant === "page" ? "h-12" : "h-11"

  /*
   * The navbar's field is filled, the search page's is white.
   *
   * Not a cosmetic whim: in the navbar the field sits on white and needs its
   * own fill to read as a control at all, which is how the navbar design draws
   * it. On the search page it sits on a white band of its own with a heading
   * beneath, where a tint would fight the page rather than separate from it.
   */
  const fieldTone =
    variant === "page"
      ? "bg-white border-kudlz-border"
      : "bg-kudlz-coral-light border-transparent"

  const activeId = useMemo(
    () =>
      activeIndex >= 0 && rows[activeIndex]
        ? `${listId}-${rows[activeIndex].id}`
        : undefined,
    [activeIndex, rows, listId],
  )

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <form onSubmit={onSubmit} role="search">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-kudlz-muted"
            aria-hidden="true"
          />

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            autoFocus={autoFocus}
            aria-label="Search products"
            autoComplete="off"
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listId : undefined}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            className={`
              ${fieldHeight}
              w-full

              rounded-full

              border
              ${fieldTone}

              pl-11
              pr-10

              text-[14px]

              text-kudlz-primary

              outline-none
              focus-visible:outline-none

              transition-colors

              placeholder:text-kudlz-muted

              focus:border-kudlz-coral
            `}
          />

          {query.length > 0 && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className="
                absolute
                right-2.5
                top-1/2
                -translate-y-1/2

                rounded-full

                p-1

                text-[#9d9ec0]

                transition-colors

                hover:bg-[#f2f3f8]
                hover:text-kudlz-primary
              "
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {variant === "nav" && query.length === 0 && (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md bg-white font-sans text-[12px] text-kudlz-primary shadow-[0_1px_2px_rgb(var(--k-primary)/0.15)] max-md:hidden"
            >
              /
            </kbd>
          )}
        </div>
      </form>

      {/* ======================================================
          DROPDOWN
         ====================================================== */}

      {showDropdown && (
        <div
          className="
            absolute
            left-0
            right-0
            top-[calc(100%+8px)]
            z-50

            overflow-hidden

            rounded-[16px]

            border
            border-kudlz-border

            bg-white

            shadow-[0_12px_32px_rgba(28,30,108,0.14)]
          "
        >
          {tooShort ? (
            <p className="px-4 py-5 text-center text-[12.5px] text-[#8283ae]">
              Keep typing to see suggestions.
            </p>
          ) : error ? (
            <p className="px-4 py-5 text-center text-[12.5px] text-[#b4482f]">
              {error}
            </p>
          ) : isLoading && rows.length === 0 ? (
            <p className="flex items-center justify-center gap-2 px-4 py-5 text-[12.5px] text-[#8283ae]">
              <Spinner className="h-4 w-4 text-kudlz-primary" label="Searching" />
              Searching…
            </p>
          ) : noResults ? (
            <div className="px-4 py-6 text-center">
              <p className="text-[13px] font-semibold text-kudlz-primary">
                No matches for “{trimmed}”
              </p>
              <p className="mt-1 text-[12px] text-[#8283ae]">
                Try a brand, a pet type, or a simpler word.
              </p>
              <SuggestProductTrigger onClick={openSuggest} className="mt-4" />
            </div>
          ) : (
            <>
            <ul
              id={listId}
              role="listbox"
              aria-label="Search suggestions"
              className="max-h-[420px] overflow-y-auto"
            >
              {/* ============================================
                  BRANDS & CATEGORIES
                 ============================================ */}

              {suggestions.facets.length > 0 && (
                <li
                  aria-hidden="true"
                  className="px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.1em] text-[#9d9ec0]"
                >
                  Brands &amp; categories
                </li>
              )}

              {suggestions.facets.map((facet) => {
                const index = rows.findIndex((r) => r.id === facet.id)
                const active = index === activeIndex

                return (
                  <li key={facet.id} role="presentation">
                    <Link
                      id={`${listId}-${facet.id}`}
                      role="option"
                      aria-selected={active}
                      href={facet.href}
                      onClick={() => setOpen(false)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`
                        flex
                        items-center
                        gap-3

                        px-4
                        py-2.5

                        transition-colors

                        ${active ? "bg-kudlz-coral-light" : "hover:bg-[#f2f3f8]"}
                      `}
                    >
                      <Tag
                        className="h-4 w-4 shrink-0 text-[#7778a7]"
                        aria-hidden="true"
                      />

                      <span className="min-w-0 flex-1 truncate text-[13px] text-kudlz-primary">
                        <Highlighted text={facet.label} query={trimmed} />
                      </span>

                      <span className="shrink-0 text-[11.5px] text-[#8283ae]">
                        {facet.count}{" "}
                        {facet.count === 1 ? "product" : "products"}
                      </span>
                    </Link>
                  </li>
                )
              })}

              {/* ============================================
                  PRODUCTS
                 ============================================ */}

              {suggestions.products.length > 0 && (
                <li
                  aria-hidden="true"
                  className="px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.1em] text-[#9d9ec0]"
                >
                  Products
                </li>
              )}

              {suggestions.products.map((product) => {
                const index = rows.findIndex((r) => r.id === product.id)
                const active = index === activeIndex

                return (
                  <li key={product.id} role="presentation">
                    <Link
                      id={`${listId}-${product.id}`}
                      role="option"
                      aria-selected={active}
                      href={product.href}
                      onClick={() => setOpen(false)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`
                        flex
                        items-center
                        gap-3

                        px-4
                        py-2.5

                        transition-colors

                        ${active ? "bg-kudlz-coral-light" : "hover:bg-[#f2f3f8]"}
                      `}
                    >
                      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[9px] border border-[#f2f3f8] bg-kudlz-coral-light">
                        <ProductImage
                          src={product.thumbnail}
                          alt=""
                          sizes="40px"
                          iconClassName="h-3.5 w-3.5"
                        />
                      </span>

                      <span className="min-w-0 flex-1">
                        {product.brand && (
                          <span className="block truncate text-[11px] text-[#8283ae]">
                            <Highlighted text={product.brand} query={trimmed} />
                          </span>
                        )}
                        <span className="block truncate text-[12.5px] font-medium text-kudlz-primary">
                          <Highlighted text={product.title} query={trimmed} />
                        </span>
                      </span>

                      {product.price !== null && (
                        <span className="shrink-0 text-[12.5px] font-bold text-kudlz-primary">
                          {formatCurrency(product.price, "inr")}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}

              {/* ============================================
                  VIEW ALL
                 ============================================ */}

            </ul>
              <div className="border-t border-kudlz-divider">
                <button
                  type="button"
                  onClick={() => runSearch(query)}
                  className="
                    flex
                    w-full
                    items-center
                    justify-between
                    gap-3

                    px-4
                    py-3

                    text-left

                    transition-colors

                    hover:bg-[#f2f3f8]
                  "
                >
                  <span className="text-[12.5px] font-bold text-[#7778a7]">
                    View all results for “{trimmed}”
                  </span>

                </button>
                <p className="border-t border-kudlz-divider px-4 py-2.5 text-[12px] text-[#8283ae]">
                  Don&apos;t see your product?{" "}
                  <button
                    type="button"
                    onClick={openSuggest}
                    className="font-semibold text-kudlz-coral-ink underline-offset-2 hover:underline"
                  >
                    Suggest it
                  </button>
                </p>
              </div>
            </>
          )}
        </div>
      )}

      <ProductSuggestionModal
        open={suggestTerm !== null}
        onClose={closeSuggest}
        source="search_dropdown"
        searchTerm={suggestTerm ?? ""}
      />
    </div>
  )
}
