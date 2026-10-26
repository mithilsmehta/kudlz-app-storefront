"use client"

import { useEffect, useState } from "react"

import { getProducts, type Product } from "@/lib/api"

/**
 * ============================================================
 * useCatalogue — the whole live catalogue, loaded in the browser
 * ============================================================
 *
 * For the listings that filter the full catalogue client-side (breed rails,
 * taxonomy category grids, need grids). Each used to own a copy of the same
 * fetch-in-an-effect, with its own idea of loading and failure; this is the
 * one copy, and every caller keeps its own filtering and its own markup.
 *
 * ONE REQUEST PER PAGE VIEW. A page that mounts several of these (a taxonomy
 * page with a dogs grid and a cats grid) shares one in-flight request instead
 * of downloading the catalogue once per grid. The settled answer is reused for
 * SHARE_MS and then dropped, so a long browsing session picks up price and
 * stock changes on the next page rather than holding the first answer forever
 * — the same freshness the server-rendered listings get from revalidate 60.
 * An empty answer (getProducts() swallows failures and returns []) is never
 * shared, so the next mount asks again.
 */

const SHARE_MS = 60_000

let shared: { request: Promise<Product[]>; at: number; settled?: Product[] } | null = null

/** Every client listing loads the catalogue through here, so navigating between them reuses one download (QA KQA-05). */
export function loadCatalogue(): Promise<Product[]> {
  if (shared && Date.now() - shared.at < SHARE_MS) return shared.request

  const request = getProducts().then((all) => {
    if (all.length === 0 && shared?.request === request) shared = null
    else if (shared?.request === request) shared.settled = all
    return all
  })
  request.catch(() => {
    if (shared?.request === request) shared = null
  })
  shared = { request, at: Date.now() }
  return request
}

/**
 * The catalogue right now, if a fresh copy has already arrived. Lets a page
 * coming back via Back render its full grid on the first paint, which is what
 * lets the browser restore the scroll position (QA KQA-08).
 */
export function peekCatalogue(): Product[] | null {
  return shared?.settled && Date.now() - shared.at < SHARE_MS ? shared.settled : null
}

export type CatalogueState = "loading" | "ready" | "error"

export function useCatalogue(): { products: Product[]; state: CatalogueState } {
  const [products, setProducts] = useState<Product[]>([])
  const [state, setState] = useState<CatalogueState>("loading")

  useEffect(() => {
    let cancelled = false

    loadCatalogue()
      .then((all) => {
        if (cancelled) return
        setProducts(all)
        setState("ready")
      })
      .catch(() => {
        if (!cancelled) setState("error")
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { products, state }
}
