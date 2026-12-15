/**
 * Medusa Store API client — the web counterpart of apps/mobile-ios/src/services/api.ts.
 *
 * The two files are deliberately kept in step: same endpoints, same field
 * selections, same error handling, so the website and the app behave
 * identically against the same backend. Two things necessarily differ:
 *
 *   - Storage. The app uses AsyncStorage; the browser uses localStorage, which
 *     is synchronous but is wrapped in the same async signatures so the calling
 *     code (contexts, screens) ports over unchanged.
 *   - Backend URL. The app sniffs the Expo dev-server LAN IP so a phone can
 *     reach the dev machine. The browser goes through a same-origin proxy
 *     instead — see API_BASE_URL below.
 */

const stripTrailingSlash = (url: string) => url.replace(/\/+$/, "")

/**
 * Where the backend actually lives. Used for server-side calls, and as the
 * rewrite target in next.config.js.
 */
export const MEDUSA_BACKEND_URL = stripTrailingSlash(
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000",
)

/**
 * What the browser is told to call: a path on this origin, proxied to
 * MEDUSA_BACKEND_URL by the rewrite in next.config.js.
 *
 * This is deliberate and load-bearing. Calling the backend host directly from
 * the browser made the site depend on every visitor's DNS being willing to
 * resolve that host — and when a resolver refuses it (some phone hotspots,
 * captive-portal Wi-Fi, corporate or ad-blocking DNS), the page still loads and
 * simply shows no products, which looks like a broken deployment rather than a
 * network problem. Going through this origin means the only hostname the
 * visitor resolves is the one that already served them the page.
 *
 * Server-side rendering keeps the absolute URL, because `fetch("/store/...")`
 * has no origin to resolve against outside a browser.
 */
/**
 * Where the server process reaches the backend. Inside the Docker network that is
 * http://backend:9000 — a request that never leaves the host, instead of hairpinning
 * out through the public address and back in. Unset outside containers, where it
 * correctly falls back to the public URL.
 *
 * Not a NEXT_PUBLIC_ var on purpose: the internal hostname is meaningless to a
 * browser and must not be inlined into the client bundle.
 */
const SERVER_BACKEND_URL = stripTrailingSlash(
  process.env.MEDUSA_BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
    "http://localhost:9000",
)

const API_BASE_URL =
  typeof window === "undefined" ? SERVER_BACKEND_URL : "/api/medusa"

/**
 * Where the browser sends uploads (photos, videos, the pet avatar). The firewall in front of
 * kudlz.pet refuses any request body over about 8 KB on /api/medusa with a bare 403, so uploads
 * go straight to the public backend instead, which allows kudlz.pet in its CORS list and accepts
 * them. Falls back to the proxy when no public URL is set (local development).
 */
const UPLOAD_BASE_URL =
  typeof window === "undefined"
    ? SERVER_BACKEND_URL
    : stripTrailingSlash(process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "") || "/api/medusa"

// CI/CD trigger: rebuild with the current NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY env var value.
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY

/*
 * Say so, loudly, when a production process falls back to localhost.
 *
 * The fallbacks above are right for local development and wrong everywhere
 * else, but they fail silently: a deploy missing NEXT_PUBLIC_MEDUSA_BACKEND_URL
 * serves a page that renders perfectly and then shows no products, because only
 * the API calls time out against a localhost that isn't there. That symptom
 * reads as a broken backend, and the real cause — one absent env var — is
 * invisible.
 *
 * Warned rather than thrown on purpose. These are module-level constants, so
 * they are evaluated during `next build` as well as at runtime, and throwing
 * here would turn a missing build arg into a failed image build rather than a
 * diagnosable one. A line in the server log costs nothing and points straight
 * at the cause.
 *
 * Server-side only: the browser never reads these, and a warning there would
 * just be noise in every visitor's console.
 */
if (
  typeof window === "undefined" &&
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
) {
  console.error(
    "[storefront] NEXT_PUBLIC_MEDUSA_BACKEND_URL is not set — falling back to " +
      "http://localhost:9000, which will not resolve in production. Every Store " +
      "API call will fail and the site will render with no products. Set it in " +
      "the environment and rebuild (it is inlined at build time).",
  )
}

if (typeof window === "undefined" && process.env.NODE_ENV === "production" && !PUBLISHABLE_API_KEY) {
  console.error(
    "[storefront] NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY is not set — the Store API " +
      "rejects every request without it. Set it in the environment and rebuild.",
  )
}

import { CHATBOT_UNAVAILABLE_MESSAGE, readChatbotReply } from "./chatbotErrors"
import type { KarmaApplication } from "./karma"
import { MEDUSA_CATALOG_TAG } from "./revalidate"
import {
  buildCategoryFacetResolver,
  CategoryFacetResolver,
  withDerivedFacets,
} from "@/lib/categoryFacets"

const TOKEN_KEY = "@medusa_auth_token"
/** The signed-in customer as last read, so a server hiccup does not show them signed out. */
const CUSTOMER_KEY = "@kudlz_customer"
const CART_ID_KEY = "@medusa_cart_id"
const SESSION_ID_KEY = "@medusa_session_id"

/**
 * localStorage throws in a few real situations — Safari private mode, blocked
 * site data — and simply doesn't exist during server rendering. Both are
 * treated as "no stored value" rather than crashing the page.
 */
const readStorage = (key: string): string | null => {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const writeStorage = (key: string, value: string | null): void => {
  if (typeof window === "undefined") return
  try {
    if (value) {
      window.localStorage.setItem(key, value)
    } else {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Non-fatal: the session just won't survive a reload.
  }
}

// Token Management
export const getStoredToken = async (): Promise<string | null> =>
  readStorage(TOKEN_KEY)

export const setStoredToken = async (token: string | null): Promise<void> => {
  writeStorage(TOKEN_KEY, token)
  // Signing out forgets the saved customer along with the token.
  if (!token) writeStorage(CUSTOMER_KEY, null)
}

export const getCachedCustomer = (): Customer | null => {
  const raw = readStorage(CUSTOMER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Customer
  } catch {
    return null
  }
}

export const setCachedCustomer = (customer: Customer | null): void => {
  writeStorage(CUSTOMER_KEY, customer ? JSON.stringify(customer) : null)
}

/** True when the server rejected the sign-in itself, rather than being unreachable. */
const isAuthRejection = (e: unknown): boolean => {
  const status = (e as { status?: number })?.status
  return status === 401 || status === 403
}

/**
 * Swap the saved token for a fresh one, so a customer who keeps visiting is
 * never signed out (each token lasts 30 days from its last renewal — see
 * backend store/auth/token/refresh).
 *
 *   'renewed' — a new token is saved.
 *   'expired' — the server refused the token (expired, or the account is gone).
 *   'offline' — no answer; the saved token is kept and tried again next time.
 */
export const renewSession = async (): Promise<"renewed" | "expired" | "offline"> => {
  try {
    const data = await apiRequest<{ token?: string }>("/store/auth/token/refresh", {
      method: "POST",
    })
    if (!data.token) return "offline"
    await setStoredToken(data.token)
    return "renewed"
  } catch (e) {
    return isAuthRejection(e) ? "expired" : "offline"
  }
}

/**
 * The signed-in customer, telling a rejected sign-in apart from a failed
 * request. getCurrentCustomer() answers null for both, which signed people out
 * whenever the backend was briefly unreachable.
 */
export const loadSignedInCustomer = async (): Promise<Customer | "expired" | "offline"> => {
  try {
    const data = await apiRequest<{ customer: Customer }>("/store/customers/me")
    return data.customer ?? "offline"
  } catch (e) {
    return isAuthRejection(e) ? "expired" : "offline"
  }
}

// Cart ID Management
export const getStoredCartId = async (): Promise<string | null> =>
  readStorage(CART_ID_KEY)

export const setStoredCartId = async (cartId: string | null): Promise<void> => {
  writeStorage(CART_ID_KEY, cartId)
}

// Delivery location — the pincode the customer detected or typed, so the
// delivery widget and product-page ETA stay in sync without re-asking on every
// page. Per-browser only: this deliberately never leaves localStorage, unlike
// the cart id, so there is nothing to reconcile with a signed-in account's own
// saved addresses.
const DELIVERY_LOCATION_KEY = "@delivery_location"

export interface StoredDeliveryLocation {
  pincode: string
  city: string | null
}

export const getStoredDeliveryLocation = (): StoredDeliveryLocation | null => {
  const raw = readStorage(DELIVERY_LOCATION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredDeliveryLocation
  } catch {
    return null
  }
}

/** Fired on window when something other than the header widget changes the stored location (QA BUG-10). */
export const DELIVERY_LOCATION_EVENT = "kudlz:delivery-location"

export const setStoredDeliveryLocation = (
  location: StoredDeliveryLocation | null,
): void => {
  writeStorage(
    DELIVERY_LOCATION_KEY,
    location ? JSON.stringify(location) : null,
  )
}

// Anonymous Session ID — identifies a visitor with no customer account to the
// recommendation engine's event tracking. Generated once and reused for the
// life of the browser's localStorage, same lifecycle as the cart id.
export const getOrCreateSessionId = async (): Promise<string> => {
  const existing = readStorage(SESSION_ID_KEY)
  if (existing) return existing
  const generated =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`
  writeStorage(SESSION_ID_KEY, generated)
  return generated
}

// Fetch helper with headers
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  baseUrl: string = API_BASE_URL,
): Promise<T> {
  const token = await getStoredToken()

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(PUBLISHABLE_API_KEY
      ? { "x-publishable-api-key": PUBLISHABLE_API_KEY }
      : {}),
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
    /*
     * `cache` and `next.revalidate` can't both be set (Next throws) — this
     * helper backs every Medusa call, personalized (cart, orders, auth) and
     * public (catalog, menu counts) alike, so the safe default stays
     * `no-store` and a caller passes `next: { revalidate }` to opt a
     * specific, non-personalized endpoint into caching instead.
     */
    ...(options.next ? {} : { cache: "no-store" }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const errorMessage =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`
    // The status rides along so callers can tell a 401 from any other failure.
    throw Object.assign(new Error(errorMessage), { status: response.status })
  }

  return data as T
}

// ---- Medusa API Functions ----

// Products
export interface ProductVariant {
  id: string
  title: string
  sku?: string
  metadata?: Record<string, unknown> | null
  calculated_price?: {
    calculated_amount: number
    original_amount?: number
    currency_code: string
  }
  prices?: Array<{
    amount: number
    currency_code: string
  }>
  /*
   * Real stock, straight from Medusa's inventory module rather than the
   * `metadata.inStock` demo flag the seed stamps. Only present when the
   * request asks for `+variants.inventory_quantity` — see PRODUCT_FIELDS.
   *
   * All three matter together and none of them means anything alone:
   * `manage_inventory` false is a variant Medusa does not count at all (a
   * service, a made-to-order item) and is always purchasable, and
   * `allow_backorder` keeps a variant purchasable at zero. Reading
   * `inventory_quantity` on its own would wrongly hide both.
   */
  inventory_quantity?: number
  manage_inventory?: boolean
  allow_backorder?: boolean
}

export interface Product {
  id: string
  title: string
  handle?: string
  subtitle?: string
  description?: string
  thumbnail?: string
  images?: Array<{ id: string; url: string }>
  variants?: ProductVariant[]
  /*
   * The product's whole category chain, parents included: a product filed
   * under "Adult" also carries its parent "Dog Dry Food". `parent_category_id`
   * is what tells the two apart — null on a top-level department — and the
   * homepage category rail uses it to list departments rather than leaves.
   */
  categories?: Array<{
    id: string
    name: string
    handle?: string
    parent_category_id?: string | null
  }>
  metadata?: Record<string, unknown> | null
  created_at?: string
  /** `namespace:category:value` tags — see lib/productTags.ts for labels. */
  tags?: Array<{ id: string; value: string }>
  /** The Medusa collection — on this catalogue, one collection per brand. */
  collection?: { title?: string; handle?: string } | null
}

/**
 * ============================================================
 * AVAILABILITY — WHAT THE STOREFRONT IS ALLOWED TO SHOW
 * ============================================================
 *
 * A variant is purchasable when Medusa is not counting it, when it is
 * backorderable, or when there is stock on hand. A product is purchasable when
 * any one of its variants is — a 20kg bag being sold out must not take the 7kg
 * bag off the site with it.
 *
 * UNDEFINED IS TREATED AS AVAILABLE, deliberately. A response that did not ask
 * for `+variants.inventory_quantity`, an older cached payload, a product with
 * no variants at all — none of those are evidence of a stock-out, and guessing
 * "sold out" from missing data would empty the catalogue on a field-list
 * mistake. The failure mode is showing something that turns out to be
 * unavailable at checkout, which Medusa itself then refuses; the opposite
 * failure mode is an invisible catalogue, which nobody would notice was a bug.
 */
/** Most units of this variant one order can take: its stock when Medusa tracks it without backorders, else no cap. */
export const maxOrderQuantity = (variant: ProductVariant | null | undefined): number => {
  if (!variant || variant.manage_inventory === false || variant.allow_backorder === true) return Infinity
  return typeof variant.inventory_quantity === "number" ? Math.max(1, variant.inventory_quantity) : Infinity
}

export const isVariantAvailable = (variant: ProductVariant): boolean => {
  if (variant.manage_inventory === false) return true
  if (variant.allow_backorder === true) return true
  if (typeof variant.inventory_quantity !== "number") return true
  return variant.inventory_quantity > 0
}

export const isProductAvailable = (product: Product): boolean => {
  const variants = product.variants ?? []
  if (variants.length === 0) return true
  return variants.some(isVariantAvailable)
}

/*
 * `metadata.inStock` IS DELIBERATELY NOT CONSULTED HERE, and it is worth
 * knowing why before anyone adds it back as an override.
 *
 * It is a seed artifact, not a signal. The workbook importer
 * (backend src/scripts/replace-workbook-catalogue.ts) writes `inStock: false`
 * as a literal on every row it creates, then stocks 100 units of each — so all
 * 348 imported products claim to be sold out while Medusa's inventory says
 * they are not, and nothing an admin does in the dashboard ever changes the
 * flag. Honouring it would empty three quarters of the catalogue the moment
 * this filter went live.
 *
 * To take a product off the storefront by hand, use the levers Medusa already
 * has and that the admin actually updates: set its status to draft, or remove
 * it from the sales channel. Both are already respected by /store/products,
 * so neither needs any code here.
 */

/**
 * Drops everything a shopper cannot buy right now.
 *
 * Applied inside the LISTING fetchers below rather than in each page, so every
 * surface — home rails, department pages, search, recommendations, /products —
 * hides a sold-out product without each one remembering to. Because
 * apiRequest() runs with `cache: "no-store"`, restocking a variant in the
 * admin brings the product back on the very next page load; there is no cache
 * to bust and no revalidation window to wait out.
 *
 * getProduct/getProductByHandle deliberately do NOT use this: a direct link to
 * a sold-out product should still render its page (and say it is sold out)
 * rather than 404, which is both better for anyone holding the link and better
 * for the indexed URL once it is back in stock.
 */
const availableOnly = (products: Product[]): Product[] =>
  products.filter(isProductAvailable)

/**
 * ============================================================
 * DERIVED FACETS — ONE PLACE, SO EVERY PAGE AGREES
 * ============================================================
 *
 * Products come out of the fetchers below with their `metadata` facets filled
 * in from the category tree wherever they were blank. See lib/categoryFacets.ts
 * for what is derived and why; the short version is that a product added by
 * hand in the admin has a category and no metadata, and every filter on the
 * site except the category tree reads metadata.
 *
 * DOING IT HERE RATHER THAN IN EACH PAGE is the whole point. The Pet Type
 * filter, the Category filter, the /dog and /cat departments, Shop by Need and
 * the recommendation scoring all read the same three fields; patching them at
 * the single point where a product enters the app is what stops those surfaces
 * from disagreeing about the same product.
 *
 * The tree is fetched once and reused for the life of the page. It is a
 * promise rather than a value so that concurrent first callers — /products
 * asks for products and the tree at the same moment — share one request
 * instead of racing two. A failure is not cached: the next caller retries, and
 * until then products simply pass through unpatched, which degrades to the old
 * behavior rather than to an error.
 */
let facetResolverPromise: Promise<CategoryFacetResolver | null> | null = null

const getFacetResolver = (): Promise<CategoryFacetResolver | null> => {
  if (!facetResolverPromise) {
    facetResolverPromise = getCategoryTree()
      .then((rows) =>
        rows.length ? buildCategoryFacetResolver(rows) : null,
      )
      .catch(() => {
        facetResolverPromise = null
        return null
      })
  }
  return facetResolverPromise
}

/** Availability filter and facet derivation, in the order they must happen. */
const prepareProducts = async (products: Product[]): Promise<Product[]> =>
  withDerivedFacets(availableOnly(products).map(withKudlzCopy), await getFacetResolver())

/**
 * Imported copy names the sister store ("…, now available at Charwaha"). The
 * products are shared with that storefront, so it is dropped here rather than
 * edited in the catalogue (QA BUG-016).
 */
const withKudlzCopy = (product: Product): Product =>
  product.description?.includes("Charwaha")
    ? { ...product, description: product.description.replace(/,?\s*now available at Charwaha/gi, "") }
    : product

/**
 * Facet derivation only, for the single-product fetchers.
 *
 * No availability filter here on purpose — see availableOnly's note. A direct
 * link to a sold-out product still renders its page; it just needs the same
 * derived facets as everywhere else so its breadcrumbs, related products and
 * department all agree with the listing it came from.
 */
const prepareProduct = async (product: Product): Promise<Product> =>
  (await prepareProductOrNull(product)) as Product

const prepareProductOrNull = async (
  product: Product | null,
): Promise<Product | null> => {
  if (!product) return null
  const [prepared] = withDerivedFacets([withKudlzCopy(product)], await getFacetResolver())
  return prepared ?? product
}

// Only a resolved id is cached. getRegions() swallows errors and returns [],
// so caching an empty result would leave the process unpriced until restart
// (e.g. when the storefront boots before Medusa is ready).
// The in-flight lookup is shared too, so concurrent callers make one request (QA BUG-021).
let cachedRegionId: Promise<string | undefined> | undefined

export const getDefaultRegionId = (): Promise<string | undefined> => {
  if (cachedRegionId) return cachedRegionId
  const lookup = getRegions().then((regions) => {
    const id = (regions.find((r) => r.currency_code === "inr") || regions[0])?.id
    if (!id && cachedRegionId === lookup) cachedRegionId = undefined
    return id
  })
  cachedRegionId = lookup
  return lookup
}

/**
 * Every scalar is named explicitly alongside the relations, and that is
 * load-bearing rather than verbose. Medusa's `fields` param switches from
 * "defaults plus these relations" to "only these" the moment a scalar column is
 * named — so listing `metadata` without also listing `description` and
 * `thumbnail` silently drops them from the response, and a product page renders
 * with no description at all. Keep this list in step with the Product interface
 * below.
 */
const PRODUCT_FIELDS =
  "fields=id,title,handle,subtitle,description,thumbnail,created_at,metadata," +
  "*variants,*variants.calculated_price,*images,*categories,tags.id,tags.value," +
  "collection.title,collection.handle," +
  /*
   * `+` rather than a bare name, and that matters: every other entry in this
   * list REPLACES Medusa's defaults, but inventory_quantity is a computed
   * field the store API only attaches when it is explicitly added on top. Drop
   * the plus and it silently comes back undefined, which isAvailable() would
   * then read as "no stock information" and treat as in stock — so the
   * out-of-stock filter would quietly stop hiding anything.
   */
  "+variants.inventory_quantity"

/*
 * Products by id go in batches: past ~45 ids the /store/products URL passes the
 * ~2,000 characters the API gateway accepts and it answers 403 before Medusa
 * sees it. Each batch carries its own limit, so Medusa's default page of 50
 * never cuts a long list short.
 */
const ID_BATCH = 30
const fetchProductsInBatches = async (
  ids: string[],
  extraParams: string,
  signal?: AbortSignal,
): Promise<Product[]> => {
  const batches: string[][] = []
  for (let i = 0; i < ids.length; i += ID_BATCH) batches.push(ids.slice(i, i + ID_BATCH))
  const pages = await Promise.all(
    batches.map((batch) =>
      apiRequest<{ products: Product[] }>(
        `/store/products?${PRODUCT_FIELDS}&${batch.map((id) => `id[]=${encodeURIComponent(id)}`).join("&")}` +
          `&limit=${batch.length}${extraParams}`,
        { signal },
      ),
    ),
  )
  return pages.flatMap((page) => page.products || [])
}

// The real catalog is 393 products (imported by the backend's
// import-kudlz-products.ts) plus CHARWAHA's, and this limit was 300 — so the
// listing silently showed 300 of 398 and looked like products had failed to
// import. Kept well clear of the current size rather than merely above it,
// because /products still paginates CLIENT-side over the whole set: everything
// has to arrive in this one response. Raise it again before the catalog
// approaches 1000, or switch to real server-side pagination, which is the
// proper fix once the catalog is bigger than one response should carry.
const PRODUCT_LIST_LIMIT = 1000

const fetchProducts = async (options: RequestInit = {}): Promise<Product[]> => {
  // Start the category tree now so it downloads alongside the products, not after (QA KQA-05).
  void getFacetResolver()
  const regionId = await getDefaultRegionId()
  const regionParam = regionId ? `&region_id=${regionId}` : ""
  const data = await apiRequest<{ products: Product[] }>(
    `/store/products?${PRODUCT_FIELDS}&limit=${PRODUCT_LIST_LIMIT}${regionParam}`,
    options,
  )
  return prepareProducts(data.products || [])
}

const CATALOGUE_TTL_MS = 60_000
let catalogueCache: { at: number; products: Promise<Product[]> } | null = null
/** The last catalogue that arrived, served while a newer one downloads. */
let lastCatalogue: Product[] | null = null

/**
 * The whole catalogue for server-rendered pages that derive structure from it
 * (Shop by Brand, /products). Unlike getProducts it THROWS on failure, so a
 * Medusa outage can be told apart from an empty catalogue.
 *
 * Held in this server process for a minute rather than in Next's Data Cache:
 * the response is over 2 MB, past that cache's per-item limit, so
 * `next: { revalidate }` silently cached nothing. A failed fetch is not kept.
 *
 * Once a copy has arrived, an expired minute starts the next download and
 * answers with the last copy meanwhile, so no visitor waits on the refresh.
 */
export const getCatalogue = (): Promise<Product[]> => {
  if (catalogueCache && Date.now() - catalogueCache.at < CATALOGUE_TTL_MS) {
    return catalogueCache.products
  }
  const entry = { at: Date.now(), products: fetchProducts() }
  catalogueCache = entry
  entry.products.then(
    (products) => {
      lastCatalogue = products
    },
    () => {
      if (catalogueCache === entry) catalogueCache = null
    },
  )
  return lastCatalogue ? Promise.resolve(lastCatalogue) : entry.products
}

export const getProducts = async (): Promise<Product[]> => {
  try {
    return await fetchProducts()
  } catch (e) {
    console.log("Error fetching products:", e)
    return []
  }
}

/*
 * Only what the Dogs and Cats menus read to list a brand: its name (getBrand),
 * its pet (getPetTypes, incl. the category fallback) and its stock
 * (isProductAvailable). No prices, images or descriptions, so no region.
 */
const MENU_PRODUCT_FIELDS =
  "fields=id,title,metadata,categories.id,categories.name,tags.value,collection.title," +
  "variants.id,variants.manage_inventory,variants.allow_backorder,+variants.inventory_quantity"

let menuCataloguePromise: Promise<Product[]> | null = null

/**
 * The catalogue as the mega menus need it, fetched once per page load and
 * shared by every open of either menu. An empty or failed answer is not kept,
 * so the next open asks again.
 */
export const getMenuCatalogue = (): Promise<Product[]> => {
  if (menuCataloguePromise) return menuCataloguePromise
  const request = apiRequest<{ products: Product[] }>(
    `/store/products?${MENU_PRODUCT_FIELDS}&limit=${PRODUCT_LIST_LIMIT}`,
  )
    .then((data) => prepareProducts(data.products || []))
    .catch((e): Product[] => {
      console.log("Error fetching menu catalogue:", e)
      return []
    })
    .then((products) => {
      if (products.length === 0 && menuCataloguePromise === request) menuCataloguePromise = null
      return products
    })
  menuCataloguePromise = request
  return request
}

/**
 * Full-text product search, for the search box's suggestions and for /search.
 *
 * Medusa's `q` searches title, description and variant SKU server-side. Until
 * now this storefront had no server search at all: /products fetched the whole
 * catalogue and matched `title.includes(needle)` in the browser, so a query
 * that appeared in a description or a SKU found nothing, and every keystroke
 * filtered 393 products the page had already downloaded.
 *
 * `signal` is what makes this safe to call while somebody is typing: the caller
 * aborts the previous request before starting the next, so a slow response for
 * "roy" can never arrive after "royal canin" and overwrite it. An aborted
 * request is not an error — it is rethrown as-is so the caller can tell it
 * apart from a real failure and leave the dropdown alone.
 *
 * Unlike the other getters here this one does NOT swallow failures: the search
 * box has an error state to show, and silently returning [] would render as
 * "no results", which is a different and misleading thing to tell somebody.
 */

/**
 * ============================================================
 * SEARCH — TWO REQUESTS, ON PURPOSE
 * ============================================================
 *
 * 1. /store/search  asks Meilisearch WHICH products match and in what order,
 *    and answers with ranked product ids plus facet counts.
 * 2. /store/products fetches those ids with the region, the field list and the
 *    calculated prices the rest of this file already maintains.
 *
 * The index carries a copy of each price so it can filter and sort on one, and
 * a copy is exactly what must never be quoted to a shopper: no region, no tax,
 * and as stale as the last index write. So /store/search returns no prices at
 * all, and every figure on a search result comes from Medusa's pricing engine
 * like every other price in the storefront.
 *
 * The second request is the one this used to make on its own, with the same
 * fields — so the cost of the split is one extra round trip, not a new product
 * shape to keep in step.
 *
 * WHEN MEILISEARCH IS DOWN the backend route falls back to Medusa's own `q=`
 * and still answers with ids, so there is no fallback branch here. `engine` in
 * the response says which served it.
 */

/**
 * What /store/search returns. Ids, text and counts — deliberately no prices.
 *
 * `hits` carries only what a product is called and how it is filed. It is
 * enough to render a suggestion in the search-as-you-type dropdown, and
 * nowhere near enough to render a product card, which is the point.
 */
interface SearchIndexResponse {
  product_ids: string[]
  hits: Array<{
    id: string
    title: string
    handle: string | null
    brand: string | null
    category: string | null
    subcategory: string | null
    thumbnail?: string | null
  }>
  count: number
  /** facet name -> value -> number of matches, over the whole result set. */
  facets: Record<string, Record<string, number>>
  engine: "meilisearch" | "medusa" | "none"
}

export interface SearchFilters {
  category?: string[]
  brand?: string[]
  pet_type?: string[]
  subcategory?: string[]
}

export interface SearchResult {
  products: Product[]
  count: number
  facets: Record<string, Record<string, number>>
  engine: SearchIndexResponse["engine"]
}

/**
 * Medusa's own `q=`, resolved to priced products.
 *
 * The fallback for every way /store/search can fail to answer. Deliberately a
 * separate function rather than a branch inside searchProducts: it is the exact
 * request this file made before Meilisearch existed, and keeping it whole means
 * the degraded path is one known-good call rather than a half-built version of
 * the good one.
 */
const searchProductsViaMedusa = async (
  query: string,
  { limit, signal }: { limit: number; signal?: AbortSignal },
): Promise<SearchResult> => {
  const regionId = await getDefaultRegionId()
  const regionParam = regionId ? `&region_id=${regionId}` : ""

  const data = await apiRequest<{ products: Product[]; count?: number }>(
    `/store/products?${PRODUCT_FIELDS}&q=${encodeURIComponent(query)}` +
      `&limit=${limit}${regionParam}`,
    { signal },
  )

  const products = await prepareProducts(data.products || [])

  return {
    products,
    /*
     * The count is the length of what is actually returned, not Medusa's
     * total. Medusa counted before sold-out products were dropped, so quoting
     * it would render "24 results" above a grid of nineteen.
     */
    count: products.length,
    /* No facets: Medusa's q= computes none, so the refinement chips stay away
       rather than being faked from the page of results that came back. */
    facets: {},
    engine: "medusa",
  }
}

export const searchProducts = async (
  query: string,
  {
    limit = 24,
    signal,
    filters,
    hydrate = true,
  }: {
    limit?: number
    signal?: AbortSignal
    filters?: SearchFilters
    /**
     * Whether to make the second request and return fully priced products.
     *
     * Pass false when the caller needs only text — the search-as-you-type
     * dropdown builds term suggestions out of titles, brands and categories and
     * never shows a price, so hydrating for it would double the requests behind
     * every keystroke to render nothing extra.
     *
     * Ignored on the fallback path below, which has the full products in hand
     * already and would have to throw information away to honour it.
     */
    hydrate?: boolean
  } = {},
): Promise<SearchResult> => {
  const trimmed = query.trim()
  if (!trimmed) {
    return { products: [], count: 0, facets: {}, engine: "none" }
  }

  /**
   * ============================================================
   * 1. ASK /store/search WHICH PRODUCTS MATCH
   * ============================================================
   *
   * WHY THIS IS WRAPPED IN ITS OWN try/catch, AND WHY THAT MATTERS.
   *
   * The backend route already falls back to Medusa's `q=` when Meilisearch is
   * unreachable — but that only helps once the route itself is deployed. A
   * backend that predates the route answers 404, and the storefront then had no
   * search at all: the page rendered "Search is unavailable" for every query
   * against a catalogue that was working perfectly well.
   *
   * That is exactly what happened. The storefront was wired to /store/search
   * while the running backend was an older build, and every search failed.
   *
   * So the fallback exists on BOTH sides now. This one covers the route being
   * absent, erroring or timing out; the one inside the route covers Meilisearch
   * being down while the route is up. Search degrades in stages and never
   * simply stops.
   *
   * An abort is re-thrown rather than caught, because a superseded keystroke is
   * not a failure and must not trigger a fallback request for a query the
   * shopper has already moved on from.
   */
  let index: SearchIndexResponse

  try {
    const params = new URLSearchParams({ q: trimmed, limit: String(limit) })

    for (const [name, values] of Object.entries(filters ?? {})) {
      for (const value of values ?? []) params.append(name, value)
    }

    index = await apiRequest<SearchIndexResponse>(
      `/store/search?${params.toString()}`,
      { signal },
    )
  } catch (e: unknown) {
    if (e instanceof DOMException && e.name === "AbortError") throw e

    return searchProductsViaMedusa(trimmed, { limit, signal })
  }

  const ids = index.product_ids || []

  if (ids.length === 0) {
    return {
      products: [],
      count: index.count ?? 0,
      facets: index.facets ?? {},
      engine: index.engine ?? "none",
    }
  }

  /* ---------- 1a. Text only, when that is all the caller wants ---------- */

  if (!hydrate) {
    return {
      products: (index.hits || []).map((hit) => ({
        id: hit.id,
        title: hit.title,
        handle: hit.handle ?? undefined,
        thumbnail: hit.thumbnail ?? undefined,
        metadata: {
          brand: hit.brand,
          category: hit.category,
          subcategory: hit.subcategory,
        },
      })),
      count: index.count ?? 0,
      facets: index.facets ?? {},
      engine: index.engine ?? "none",
    }
  }

  /**
   * ============================================================
   * 2. FETCH THOSE PRODUCTS, PRICED
   * ============================================================
   *
   * The index carries a copy of each price so it can filter and sort on one,
   * and a copy is exactly what must never be quoted to a shopper: no region, no
   * tax, and as stale as the last index write. So /store/search sends no price
   * and every figure comes from Medusa's pricing engine, like every other price
   * in the storefront.
   */
  const regionId = await getDefaultRegionId()
  const regionParam = regionId ? `&region_id=${regionId}` : ""

  const data = { products: await fetchProductsInBatches(ids, regionParam, signal) }

  /*
   * Medusa returns these in its own order, which discards the ranking the
   * search just computed — the best match would land wherever the database
   * happened to put it. Reordering to `ids` is what makes the first result the
   * first result.
   *
   * A product in `ids` that Medusa did not return (deleted, or unpublished on
   * this sales channel since it was indexed) simply drops out, rather than
   * leaving a hole in the grid. So does one that is sold out: the search index
   * carries no stock, so filtering it has to happen here, on the priced
   * response, rather than in the query sent to Meilisearch.
   */
  const byId = new Map(
    (await prepareProducts(data.products || [])).map((product) => [
      product.id,
      product,
    ]),
  )

  const products = ids
    .map((id) => byId.get(id))
    .filter((product): product is Product => Boolean(product))

  return {
    products,
    /* The index's count predates the availability filter above — see the note
       on the Medusa fallback's count. */
    count: products.length,
    facets: index.facets ?? {},
    engine: index.engine ?? "none",
  }
}

/**
 * Every brand and category the catalogue actually carries, with counts.
 *
 * WHY THIS EXISTS RATHER THAN DERIVING IT FROM A SEARCH RESPONSE: Medusa's `q`
 * searches title, description and SKU — not metadata. Most brands survive that
 * because their name is in the product title ("Skatrs" finds all 11), but a
 * house brand does not: 40 products carry `metadata.brand = "KUDLZ Essentials"`
 * and not one of them says so in its title, so `q=KUDLZ` returns nothing and a
 * brand suggestion derived from those results would never appear. Searching a
 * brand you stock 40 products of and being told there are none is the worst
 * answer the search box can give.
 *
 * Deliberately cheap: ids and metadata only, which is ~21KB for the whole
 * catalogue against a full product page of several hundred. Fetched once per
 * page load and memoised on the promise, so ten keystrokes share one request
 * and a failure is retried on the next call rather than cached forever.
 */
export interface CatalogVocabulary {
  brands: Array<{ name: string; count: number }>
  categories: Array<{ value: string; count: number }>
}

let vocabularyPromise: Promise<CatalogVocabulary> | null = null

export const getCatalogVocabulary = async (): Promise<CatalogVocabulary> => {
  if (vocabularyPromise) return vocabularyPromise

  vocabularyPromise = (async () => {
    try {
      const data = await apiRequest<{ products: Product[] }>(
        `/store/products?fields=id,metadata&limit=${PRODUCT_LIST_LIMIT}`,
      )

      const brands = new Map<string, number>()
      const categories = new Map<string, number>()

      for (const product of data.products || []) {
        const brand = product.metadata?.brand
        if (typeof brand === "string" && brand.trim()) {
          brands.set(brand.trim(), (brands.get(brand.trim()) ?? 0) + 1)
        }

        const category = product.metadata?.category
        if (typeof category === "string" && category.trim()) {
          categories.set(
            category.trim(),
            (categories.get(category.trim()) ?? 0) + 1,
          )
        }
      }

      return {
        brands: [...brands].map(([name, count]) => ({ name, count })),
        categories: [...categories].map(([value, count]) => ({ value, count })),
      }
    } catch (e) {
      console.log("Error fetching catalog vocabulary:", e)
      /* Let the next caller try again rather than caching the failure. */
      vocabularyPromise = null
      return { brands: [], categories: [] }
    }
  })()

  return vocabularyPromise
}

export const getProductById = async (id: string): Promise<Product | null> => {
  try {
    const regionId = await getDefaultRegionId()
    const regionParam = regionId ? `&region_id=${regionId}` : ""
    const data = await apiRequest<{ product: Product }>(
      `/store/products/${id}?${PRODUCT_FIELDS}${regionParam}`,
    )
    return prepareProductOrNull(data.product || null)
  } catch (e) {
    console.log(`Error fetching product ${id}:`, e)
    return null
  }
}

/**
 * Looks up a product for its /product/[slug] page by Medusa's `handle` — a
 * human-readable, stable identifier distinct from the internal `id` (which
 * stays in use everywhere else: cart line items, recommendations, orders).
 * There is no "get by handle" endpoint, so this filters the list endpoint
 * instead. Falls back to treating the slug as a raw id, which covers any
 * link built before product URLs used handles.
 */
export const getProductByHandle = async (
  slug: string,
): Promise<Product | null> => {
  try {
    const regionId = await getDefaultRegionId()
    const regionParam = regionId ? `&region_id=${regionId}` : ""
    const data = await apiRequest<{ products: Product[] }>(
      `/store/products?${PRODUCT_FIELDS}&handle=${encodeURIComponent(slug)}&limit=1${regionParam}`,
    )
    if (data.products?.[0]) return prepareProduct(data.products[0])
  } catch (e) {
    console.log(`Error fetching product by handle ${slug}:`, e)
  }

  return getProductById(slug)
}

/**
 * Other pack sizes of the same product. In this catalogue each pack is its
 * own product ("… Wet Food - 150gm(5+1)", "… 150gm(24p)"), so the product page
 * finds its siblings by searching the base title and keeping only exact base
 * matches — see lib/packOptions.ts. Read-only: the store API's existing `q`
 * search, no new endpoint.
 *
 * The query is the first few words rather than the whole base: Medusa's `q`
 * is a substring match on the raw title, and a double space or odd dash in
 * one sibling's title would otherwise hide it.
 */
export const getPackSiblings = async (
  product: Product,
  parseBase: (title: string) => string | null,
): Promise<Product[]> => {
  const base = parseBase(product.title)
  if (!base) return []
  const query = base.split(" ").slice(0, 5).join(" ")

  try {
    const regionId = await getDefaultRegionId()
    const regionParam = regionId ? `&region_id=${regionId}` : ""
    const data = await apiRequest<{ products: Product[] }>(
      `/store/products?${PRODUCT_FIELDS}&q=${encodeURIComponent(query)}&limit=60${regionParam}`,
    )
    const products = await prepareProducts(data.products || [])
    return products.filter(
      (p) => p.id !== product.id && parseBase(p.title) === base,
    )
  } catch (e) {
    console.log(`Error fetching pack siblings for ${product.id}:`, e)
    return []
  }
}

/**
 * Resolves a curated, ordered list of Medusa product handles — e.g. an
 * offers-page campaign's `productHandles` — to real products, in the SAME
 * order they were given. Medusa's `handle[]` filter does not guarantee
 * response order, and a curated "Mega Offer" row re-shuffling itself on every
 * request would look broken rather than merely unordered. Handles with no
 * matching live product are silently dropped rather than left as a gap.
 */
export const getProductsByHandles = async (
  handles: string[],
): Promise<Product[]> => {
  const uniqueHandles = [...new Set(handles.map((h) => h.trim()).filter(Boolean))]
  if (uniqueHandles.length === 0) return []

  try {
    const regionId = await getDefaultRegionId()
    const regionParam = regionId ? `&region_id=${regionId}` : ""
    const handleParams = uniqueHandles
      .map((h) => `handle[]=${encodeURIComponent(h)}`)
      .join("&")
    const data = await apiRequest<{ products: Product[] }>(
      `/store/products?${PRODUCT_FIELDS}&${handleParams}&limit=${uniqueHandles.length}${regionParam}`,
    )
    const prepared = await prepareProducts(data.products || [])
    const byHandle = new Map(prepared.map((p) => [p.handle, p]))
    return uniqueHandles
      .map((h) => byHandle.get(h))
      .filter((p): p is Product => Boolean(p))
  } catch (e) {
    console.log("Error fetching products by handles:", e)
    return []
  }
}

export interface ProductReviewMedia {
  id: string
  type: "image" | "video"
  url: string
  mime_type: string | null
}

export interface ProductReview {
  id: string
  rating: number
  title: string | null
  body: string | null
  created_at?: string
  /** "Priya S." — or "KUDLZ customer" when the account has no name. */
  reviewer_name?: string
  /** Set by the backend from a real, non-cancelled order containing the product. */
  verified_purchase?: boolean
  admin_response?: string | null
  media?: ProductReviewMedia[]
}

/** The signed-in customer's own review, which they see whatever its status. */
export interface OwnProductReview extends ProductReview {
  status: "pending_moderation" | "published" | "rejected"
  moderation_reason: string | null
}

export type ReviewSort = "newest" | "highest" | "lowest"

export interface ProductReviewSummary {
  count: number
  average_rating: number
  reviews: ProductReview[]
  /** Published reviews per star, "1".."5". */
  distribution?: Record<"1" | "2" | "3" | "4" | "5", number>
  has_more?: boolean
  viewer_review?: OwnProductReview | null
}

const reviewsPath = (productId: string) =>
  `/store/feedback/products/${encodeURIComponent(productId)}/reviews`

/**
 * Real, moderated reviews from the kudlz-feedback backend module — the only
 * review data this storefront should ever show as genuine, or use for
 * Review/AggregateRating JSON-LD. The endpoint already filters to
 * `status: "published"`, so nothing pending moderation or rejected reaches
 * here (except `viewer_review`, the caller's own). `product_id` is the Medusa
 * product id, not its handle.
 *
 * Swallows errors into an empty summary — right for page render and JSON-LD.
 * The review list calls fetchProductReviews instead, which throws, so it can
 * tell "no reviews" from "could not load reviews".
 */
export const getProductReviews = async (
  productId: string,
  params: { sort?: ReviewSort; limit?: number; offset?: number } = {},
): Promise<ProductReviewSummary> => {
  try {
    return await fetchProductReviews(productId, params)
  } catch (e) {
    console.log(`Error fetching reviews for product ${productId}:`, e)
    return { count: 0, average_rating: 0, reviews: [] }
  }
}

export const fetchProductReviews = (
  productId: string,
  { sort = "newest", limit = 10, offset = 0 }: { sort?: ReviewSort; limit?: number; offset?: number } = {},
): Promise<ProductReviewSummary> => {
  const qs = new URLSearchParams({ sort, limit: String(limit), offset: String(offset) })
  return apiRequest<ProductReviewSummary>(`${reviewsPath(productId)}?${qs}`)
}

export const submitProductReview = async (
  productId: string,
  input: { rating: number; title?: string | null; body: string; media_ids: string[] },
): Promise<OwnProductReview> => {
  const data = await apiRequest<{ review: OwnProductReview }>(reviewsPath(productId), {
    method: "POST",
    body: JSON.stringify(input),
  })
  return data.review
}

/**
 * Whether the signed-in customer has ordered this product — only buyers may
 * write a review (same as the iOS app). Same rule the backend uses to mark a
 * review "Verified purchase" (apps/backend/src/lib/product-reviews/reviewer.ts):
 * any of the customer's latest 200 orders containing the product, cancelled and
 * draft orders excluded. Delivery is not required.
 *
 * Asks only for each order's status and line product ids, newest first, and
 * stops at the first match. Throws on a network error so the caller can tell
 * "has not bought it" from "could not check".
 */
export const hasPurchasedProduct = async (productId: string): Promise<boolean> => {
  const PAGE = 100
  for (let offset = 0; offset < 200; offset += PAGE) {
    const data = await apiRequest<{
      orders: { status?: string; items?: { product_id?: string | null }[] }[]
      count?: number
    }>(`/store/orders?fields=id,status,items.product_id&order=-created_at&limit=${PAGE}&offset=${offset}`)
    const orders = data.orders || []
    const found = orders.some(
      (order) =>
        order.status !== "canceled" &&
        order.status !== "draft" &&
        (order.items ?? []).some((item) => item.product_id === productId),
    )
    if (found) return true
    if (orders.length < PAGE || (data.count ?? 0) <= offset + PAGE) return false
  }
  return false
}

export const deleteProductReview = async (productId: string, reviewId: string): Promise<void> => {
  await apiRequest(`${reviewsPath(productId)}/${encodeURIComponent(reviewId)}`, { method: "DELETE" })
}

/*
 * Out-of-stock demand (backend src/api/store/stock-demand). The backend checks
 * the variant really is out of stock before recording anything, and counts a
 * visitor once per variant per day, so the view beacon can fire on every
 * selection without inflating the numbers.
 */
export const recordOutOfStockView = async (variantId: string): Promise<void> => {
  try {
    await apiRequest("/store/stock-demand/views", {
      method: "POST",
      body: JSON.stringify({ variant_id: variantId, session_id: await getOrCreateSessionId(), source: "web" }),
    })
  } catch {
    // A beacon: the shopper's page never depends on it.
  }
}

/** "Notify me when back in stock". `email` is only needed when signed out. */
export const requestRestockAlert = async (
  variantId: string,
  email?: string,
): Promise<{ waiting: boolean; email: string }> =>
  apiRequest("/store/stock-demand/restock-requests", {
    method: "POST",
    body: JSON.stringify({ variant_id: variantId, source: "web", ...(email ? { email } : {}) }),
  })

/** KUDLZ Karma pilot registration (backend src/api/store/karma-registrations). One per email; a repeat returns the existing one. */
export const registerForKarma = async (application: KarmaApplication): Promise<{ registered: boolean; already_registered: boolean }> =>
  apiRequest("/store/karma-registrations", {
    method: "POST",
    body: JSON.stringify(application),
    signal: AbortSignal.timeout(15_000),
  })

export type ContactMessage = {
  name: string
  email: string
  phone?: string
  subject: string
  message: string
}

/**
 * The /contact form (backend src/api/store/grievances). The backend emails it to
 * the support inbox and sends the customer an acknowledgement; a failed send to
 * the support inbox comes back as an error, so a resolved promise means it arrived.
 */
export const sendContactMessage = async (input: ContactMessage): Promise<{ reference_id: string }> =>
  apiRequest("/store/grievances", {
    method: "POST",
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(20_000),
  })

/** Whether the signed-in shopper is already waiting on this variant. */
export const getRestockAlertStatus = async (variantId: string): Promise<boolean> => {
  try {
    const data = await apiRequest<{ waiting: boolean }>(
      `/store/stock-demand/restock-requests?variant_id=${encodeURIComponent(variantId)}`,
    )
    return data.waiting
  } catch {
    return false
  }
}

export interface UploadedReviewMedia extends ProductReviewMedia {
  size: number
}

/**
 * Uploads one review photo or video, reporting progress (0–1) as it goes.
 *
 * Multipart rather than the base64 JSON the pet avatar uses: videos are large
 * enough that a 33% base64 overhead and holding the whole string in memory
 * both matter. XMLHttpRequest rather than fetch because fetch has no upload
 * progress, and a 20MB video with no progress looks frozen.
 *
 * `signal` aborts the upload (the form's remove button while it is running).
 */
export const uploadReviewMedia = async (
  file: File,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<UploadedReviewMedia> => {
  const token = await getStoredToken()
  const form = new FormData()
  form.append("file", file)

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", `${UPLOAD_BASE_URL}/store/feedback/review-media`)
    if (PUBLISHABLE_API_KEY) xhr.setRequestHeader("x-publishable-api-key", PUBLISHABLE_API_KEY)
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`)

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total)
    }
    xhr.onload = () => {
      let data: any = {}
      try {
        data = JSON.parse(xhr.responseText || "{}")
      } catch {
        // Non-JSON error page from a proxy; fall through to the generic message.
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.media) {
        resolve(data.media as UploadedReviewMedia)
      } else if (xhr.status === 413) {
        reject(new Error(data?.message || "That file is too large."))
      } else {
        reject(new Error(data?.message || "The upload failed. Please try again."))
      }
    }
    xhr.onerror = () => reject(new Error("The upload failed; check your connection and try again."))
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"))

    signal?.addEventListener("abort", () => xhr.abort(), { once: true })
    xhr.send(form)
  })
}

export const deleteReviewMedia = async (mediaId: string): Promise<void> => {
  await apiRequest(`/store/feedback/review-media/${encodeURIComponent(mediaId)}`, { method: "DELETE" })
}

/**
 * Fetches multiple products by id in one request, preserving the order of
 * `ids` (Medusa's `id[]` filter does not guarantee response order). Used by
 * recommendation UI, which only ever gets product IDs back from the engine
 * and resolves them against Medusa for display data.
 *
 * Sold-out products are dropped by default (availableOnly), which is right for
 * the recommendation rails. `includeUnavailable` keeps them, for callers that
 * already show a specific product and only need its display data: the
 * chatbot's cards come from the chatbot reply whether or not the product is
 * in stock, and a wishlist item must not vanish because it sold out.
 */
export const getProductsByIds = async (
  ids: string[],
  { includeUnavailable = false }: { includeUnavailable?: boolean } = {},
): Promise<Product[]> => {
  if (ids.length === 0) return []
  try {
    const regionId = await getDefaultRegionId()
    const regionParam = regionId ? `&region_id=${regionId}` : ""
    const products = await fetchProductsInBatches(ids, regionParam)
    const prepared = withDerivedFacets(
      includeUnavailable ? products : availableOnly(products),
      await getFacetResolver(),
    )
    const byId = new Map(prepared.map((p) => [p.id, p]))
    return ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p))
  } catch (e) {
    console.log("Error fetching products by ids:", e)
    return []
  }
}

/**
 * The top-level departments only — Dogs and Cats.
 *
 * `parent_category_id=null` is load-bearing rather than tidiness. The backend
 * seed builds the full mega-menu taxonomy as a real three-level category tree
 * (see seed-kudlz-catalog.ts), so an unfiltered call returns hundreds of
 * categories: every caller here wants the departments, and the endpoint's
 * default page size would otherwise truncate the list before "Dogs" was
 * reliably in it.
 */
/**
 * Top-level category trees belonging to THIS storefront, by name.
 *
 * Added when a second storefront (CHARWAHA, apps/charwaha) was put on this same
 * backend, because of a real asymmetry in Medusa: a publishable key scopes
 * /store/products to its sales channel, but it does NOT scope
 * /store/product-categories. Verified against this backend — every key returns
 * all five top-level categories.
 *
 * Without this filter, seeding CHARWAHA's Aquatics and Poultry trees makes them
 * appear in KUDLZ's own homepage quick links, leading to a listing that is
 * correctly empty (those products are not in KUDLZ's sales channel) and therefore
 * looks like a broken store. The isolation products get for free has to be done
 * by hand for categories.
 *
 * Matched on NAME rather than id or handle, because ids differ between databases
 * and this has to be right on a dev laptop and in production without editing.
 * Keep in step with the tree names in the backend's seed-kudlz-catalog.ts.
 */
const OWN_CATEGORY_NAMES = ["Dogs", "Cats"]

export const getCategories = async (): Promise<
  Array<{ id: string; name: string }>
> => {
  try {
    const data = await apiRequest<{
      product_categories: Array<{ id: string; name: string }>
    }>("/store/product-categories?parent_category_id=null&limit=20")
    const all = data.product_categories || []
    /*
     * Filtered AND ordered by OWN_CATEGORY_NAMES. The API makes no promise about
     * ordering, and a homepage whose departments swap places between loads looks
     * broken.
     */
    return OWN_CATEGORY_NAMES.map((name) =>
      all.find((c) => c.name === name),
    ).filter((c): c is { id: string; name: string } => Boolean(c))
  } catch (e) {
    return []
  }
}

/**
 * ============================================================
 * THE WHOLE CATEGORY TREE, FLAT
 * ============================================================
 *
 * Every category this backend has, parents and leaves alike, as the flat rows
 * the API returns. lib/categoryTree.ts assembles them into a tree and counts
 * products against it; nothing here knows about the shape of the storefront's
 * filter sidebar.
 *
 * WHY THIS EXISTS ALONGSIDE getCategories(). That one answers "which
 * departments does the homepage rail show" and is hardcoded to two names. This
 * one is the catalogue's real structure, three levels deep, and is what makes
 * a subcategory created in Medusa Admin — "Raw and frozen food" under Dogs ›
 * Dog Food, say — show up as a filter without anybody editing lib/taxonomy.ts.
 *
 * NO SALES-CHANNEL SCOPING IS POSSIBLE HERE. Unlike /store/products, Medusa's
 * category endpoint ignores the publishable key, so CHARWAHA's Aquatics and
 * Poultry trees come back too (see the note on OWN_CATEGORY_NAMES above).
 * They are not filtered by name: the tree builder drops every category with no
 * products behind it, and those have none in this channel, so they fall away
 * on their own. That is the more durable rule — a new tree for a third
 * storefront needs no change here.
 *
 * The limit is deliberately far above the current 287 rows. The endpoint's
 * default page size is 50, which would silently return a third of the tree and
 * render as "most of my categories vanished from the filter".
 */
export interface CategoryRow {
  id: string
  name: string
  handle: string
  parent_category_id: string | null
  rank?: number
}

export const getCategoryTree = async (): Promise<CategoryRow[]> => {
  try {
    const data = await apiRequest<{ product_categories: CategoryRow[] }>(
      "/store/product-categories" +
        "?fields=id,name,handle,parent_category_id,rank&limit=1000",
      { next: { revalidate: 60, tags: [MEDUSA_CATALOG_TAG] } },
    )
    return data.product_categories || []
  } catch (e) {
    console.log("Error fetching category tree:", e)
    return []
  }
}

// Delivery serviceability
//
// Backed by the backend's warehouse routing engine (apps/backend/src/lib/warehouses),
// not a bespoke table here. Both entry points below answer with the identical
// shape and the identical ranking — see the backend route's comment for why a
// pincode typed by hand and one derived from GPS must never disagree.
export interface ServiceabilityWarehouse {
  warehouse: string
  zone: string
  state: string | null
  primary: boolean
  eta_days: number
  proximity: number
}

export interface ServiceabilityResult {
  serviceable: boolean
  pincode: string | null
  zone: string | null
  /** Only present when a Google reverse-geocode resolved it. */
  city?: string | null
  zone_source?: "state" | "pincode"
  state?: string | null
  /** Full state name ("Karnataka") — `state` above stays the two-letter code. */
  state_name?: string | null
  eta_days?: number
  warehouses?: ServiceabilityWarehouse[]
  message?: string
}

/** Pincode -> serviceability + ETA. What the widget calls after manual entry. */
// Callers asking at the same moment (the header widget is mounted for mobile
// and desktop at once) share one request (QA BUG-021).
const serviceabilityInFlight = new Map<string, Promise<ServiceabilityResult>>()

export const getServiceability = (pincode: string): Promise<ServiceabilityResult> => {
  const pending = serviceabilityInFlight.get(pincode)
  if (pending) return pending
  const request = apiRequest<ServiceabilityResult>(
    `/store/serviceability?pincode=${encodeURIComponent(pincode)}`,
  ).finally(() => serviceabilityInFlight.delete(pincode))
  serviceabilityInFlight.set(pincode, request)
  return request
}

/**
 * GPS coordinates -> serviceability + ETA. The backend resolves the pincode
 * server-side (see the route for why the browser is not trusted to do this
 * itself) and returns the same shape as `getServiceability`.
 */
export const getServiceabilityFromCoords = async (
  latitude: number,
  longitude: number,
): Promise<ServiceabilityResult> => {
  return apiRequest<ServiceabilityResult>(
    "/store/serviceability/reverse-geocode",
    {
      method: "POST",
      body: JSON.stringify({ latitude, longitude }),
    },
  )
}

// Customer / Auth
export interface Customer {
  id: string
  email: string
  first_name?: string
  last_name?: string
  phone?: string
  company_name?: string
  created_at?: string
  metadata?: Record<string, unknown> | null
}

/**
 * Addresses are stored trimmed and lower-cased: the signup route runs every
 * identifier through `normalizeIdentifier` (backend src/lib/otp.ts) before the
 * emailpass credential is created. Medusa's credential lookup is an exact string
 * match, so sign-in has to apply the same normalization — otherwise an account
 * created as "someone@example.com" cannot be signed into by typing
 * "Someone@example.com".
 *
 * Not hypothetical: mobile keyboards auto-capitalise the first letter of a text
 * field and autofill can carry a trailing space. Both produce a 401 that reaches
 * the customer as "Invalid email or password" while the password is correct,
 * which is indistinguishable from a forgotten password and gets reported as one.
 */
const normalizeEmail = (email: string): string => email.trim().toLowerCase()

export const loginCustomer = async (
  email: string,
  password: string,
): Promise<{ token: string; customer?: Customer }> => {
  const data = await apiRequest<{ token: string; customer?: Customer }>(
    "/auth/customer/emailpass",
    {
      method: "POST",
      // Normalized here rather than in the sign-in form so that every caller is
      // covered by one choke point — including the auto-login at the end of
      // registerCustomer below.
      body: JSON.stringify({ email: normalizeEmail(email), password }),
    },
  )
  if (data.token) {
    await setStoredToken(data.token)
  }
  return data
}

export interface SignupOtpRequest {
  email: string
  phone: string
  expires_at: string
  expires_in_minutes: number
  resend_after_seconds: number
  /**
   * False when the backend has no Brevo/MSG91 credentials, in which case the
   * codes were printed to the backend log instead of sent. The page shows a
   * visible development notice rather than telling someone to check an empty
   * inbox or phone.
   */
  email_sent: boolean
  sms_sent: boolean
  sms_configured: boolean
}

/**
 * Step one of signup: ask for verification codes.
 *
 * `channel` picks which go out. The registration form verifies the phone in the
 * middle of the flow and the email only after the account exists, so it passes
 * "phone" and never asks for an email code here; "both" is the default and is
 * what any caller that still verifies both up front should use.
 *
 * Creates nothing either way. An abandoned signup leaves no half-made account
 * behind — the account only exists once registerCustomer below succeeds.
 */
export const requestSignupOtp = async (
  email: string,
  phone: string,
  channel: "both" | "phone" | "email" = "both",
): Promise<SignupOtpRequest> => {
  return apiRequest<SignupOtpRequest>("/store/signup/request-otp", {
    method: "POST",
    body: JSON.stringify({ email, phone, channel }),
  })
}

/**
 * Mid-signup check that an email address is free, asked at the email step —
 * which now comes after the phone is verified, so the code request above no
 * longer carries the address. Throws the backend's message ("An account with
 * that email already exists…") when it is taken.
 */
export const checkSignupEmail = async (email: string): Promise<void> => {
  await apiRequest("/store/signup/check-email", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
}

/**
 * Step two of signup: submit the code(s) and create the account.
 *
 * One backend call replaces the three this used to make. Verification and account
 * creation happen together server-side, which is the point — separate calls would
 * let a client skip verification and register anyway, since Medusa's own register
 * route knows nothing about our codes.
 *
 * `code` (the EMAIL code) is optional; `phone_code` is not. Omitting the email
 * code creates the account with its address unverified, to be confirmed after
 * signup through requestEmailVerification/confirmEmailVerification below. Sending
 * a wrong one still fails outright — see the route's own note.
 *
 * The login afterwards is still a separate call: the backend deliberately does not
 * mint a token, so this reuses the existing, well-tested sign-in path.
 */
export const registerCustomer = async (details: {
  email: string
  password: string
  code?: string
  phone: string
  phone_code: string
  first_name?: string
  last_name?: string
  /** The optional "send me offers" tick. Never sent as true unless the customer ticked it. */
  marketing_opt_in?: boolean
  /** The optional "use my pet's photos in marketing" tick. */
  pet_photo_marketing_opt_in?: boolean
}): Promise<{ token?: string; customer: Customer }> => {
  const { customer } = await apiRequest<{ customer: Customer }>(
    "/store/signup/complete",
    {
      method: "POST",
      body: JSON.stringify({
        email: details.email,
        password: details.password,
        code: details.code,
        phone: details.phone,
        phone_code: details.phone_code,
        first_name: details.first_name,
        last_name: details.last_name,
        // Sign-up cannot reach this call without its Terms & Privacy tick, so
        // the backend records the consent, and when it was given, on the account.
        terms_accepted: true,
        marketing_opt_in: details.marketing_opt_in === true,
        pet_photo_marketing_opt_in: details.pet_photo_marketing_opt_in === true,
        consent_source: "website",
      }),
    },
  )

  const { token } = await loginCustomer(details.email, details.password)

  return { token, customer }
}

export interface EmailVerificationState {
  email: string
  email_verified: boolean
  email_configured: boolean
}

export interface EmailVerificationRequest {
  email: string
  /**
   * True when the address was already confirmed, so no code was sent and the
   * caller should move straight on rather than showing a code form nobody can
   * fill in. Lets a refresh or a second device skip a finished step.
   */
  already_verified: boolean
  expires_at?: string
  expires_in_minutes: number
  resend_after_seconds: number
  email_sent: boolean
  email_configured: boolean
}

/**
 * Whether the signed-in customer's own email address has been confirmed.
 *
 * Distinct from the email CHANGE flow in account settings: this proves the
 * address the account already has, and touches neither the address nor the
 * login identity. It is the final step of registration — the account is created
 * as soon as the phone is verified, so the address is attached but unproven
 * until this runs.
 */
export const getEmailVerificationState = (): Promise<EmailVerificationState> =>
  apiRequest<EmailVerificationState>("/store/customers/me/email/verify")

/** Sends a fresh code to the signed-in customer's own address. */
export const requestEmailVerification = (): Promise<EmailVerificationRequest> =>
  apiRequest<EmailVerificationRequest>("/store/customers/me/email/verify", {
    method: "POST",
  })

/** Submits that code. The address being proven comes from the session, not from here. */
export const confirmEmailVerification = (
  code: string,
): Promise<{ email: string; email_verified: boolean }> =>
  apiRequest<{ email: string; email_verified: boolean }>(
    "/store/customers/me/email/verify/confirm",
    { method: "POST", body: JSON.stringify({ code }) },
  )

export interface PhoneLoginOtpRequest {
  phone: string
  expires_at: string
  expires_in_minutes: number
  resend_after_seconds: number
  sms_configured: boolean
}

/**
 * Step one of phone login: ask for a code to be texted to a phone number
 * that already has an account. Mirrors requestSignupOtp's shape, but for
 * /store/auth/phone rather than /store/signup.
 */
export const requestPhoneLoginOtp = async (
  phone: string,
): Promise<PhoneLoginOtpRequest> => {
  return apiRequest<PhoneLoginOtpRequest>("/store/auth/phone/request-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  })
}

/**
 * Step two of phone login: submit the code and get back the same
 * `{ token, customer }` shape loginCustomer() returns.
 */
export const verifyPhoneLoginOtp = async (
  phone: string,
  code: string,
): Promise<{ token: string; customer: Customer }> => {
  const data = await apiRequest<{ token: string; customer: Customer }>(
    "/store/auth/phone/verify-otp",
    {
      method: "POST",
      body: JSON.stringify({ phone, code }),
    },
  )
  if (data.token) {
    await setStoredToken(data.token)
  }
  return data
}

export interface EmailLoginOtpRequest {
  email: string
  expires_at: string
  expires_in_minutes: number
  resend_after_seconds: number
  email_configured: boolean
}

/** Email twin of requestPhoneLoginOtp: emails a sign-in code. */
export const requestEmailLoginOtp = async (
  email: string,
): Promise<EmailLoginOtpRequest> => {
  return apiRequest<EmailLoginOtpRequest>("/store/auth/email/request-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
}

export const verifyEmailLoginOtp = async (
  email: string,
  code: string,
): Promise<{ token: string; customer: Customer }> => {
  const data = await apiRequest<{ token: string; customer: Customer }>(
    "/store/auth/email/verify-otp",
    {
      method: "POST",
      body: JSON.stringify({ email, code }),
    },
  )
  if (data.token) {
    await setStoredToken(data.token)
  }
  return data
}

export const getCurrentCustomer = async (): Promise<Customer | null> => {
  try {
    const data = await apiRequest<{ customer: Customer }>("/store/customers/me")
    return data.customer || null
  } catch (e) {
    return null
  }
}

// Saved Addresses (India-only storefront — country is always "in")
export interface Address {
  id: string
  address_name?: string
  first_name: string
  last_name: string
  address_1: string
  address_2?: string
  city: string
  province?: string
  postal_code: string
  country_code: string
  phone: string
  is_default_shipping?: boolean
  is_default_billing?: boolean
}

export type AddressInput = Omit<Address, "id" | "country_code">

export const getCustomerAddresses = async (): Promise<Address[]> => {
  try {
    const data = await apiRequest<{ addresses: Address[] }>(
      "/store/customers/me/addresses",
    )
    return data.addresses || []
  } catch (e) {
    return []
  }
}

export const createCustomerAddress = async (
  address: AddressInput,
): Promise<Address[]> => {
  const data = await apiRequest<{ customer: { addresses: Address[] } }>(
    "/store/customers/me/addresses",
    {
      method: "POST",
      body: JSON.stringify({ ...address, country_code: "in" }),
    },
  )
  return data.customer.addresses
}

export const updateCustomerAddress = async (
  addressId: string,
  address: Partial<AddressInput>,
): Promise<Address[]> => {
  const data = await apiRequest<{ customer: { addresses: Address[] } }>(
    `/store/customers/me/addresses/${addressId}`,
    {
      method: "POST",
      body: JSON.stringify(address),
    },
  )
  return data.customer.addresses
}

export const deleteCustomerAddress = async (
  addressId: string,
): Promise<void> => {
  await apiRequest(`/store/customers/me/addresses/${addressId}`, {
    method: "DELETE",
  })
}

// Regions
export interface Region {
  id: string
  name: string
  currency_code: string
  countries?: Array<{ display_name: string; iso_2: string }>
}

export const getRegions = async (): Promise<Region[]> => {
  try {
    // Regions change rarely and are the same for every visitor (runbook: 1 hour).
    const data = await apiRequest<{ regions: Region[] }>("/store/regions", {
      next: { revalidate: 3600 },
    })
    return data.regions || []
  } catch (e) {
    return []
  }
}

// Cart
/**
 * One component of GST on a line — `CGST`, `SGST`, `IGST`, or the `_SHIPPING`
 * variants of those on a shipping method.
 *
 * Medusa returns the lines but only an aggregate `tax_total`, so a per-component
 * rupee figure has to be derived from `rate` against the line's own subtotal. The
 * `description` is the human string the tax provider built ("CGST @ 6% (23091000)"),
 * which is why it carries the HSN code.
 */
export interface CartTaxLine {
  id?: string
  /** "CGST" | "SGST" | "IGST" | "CGST_SHIPPING" | "SGST_SHIPPING" | "IGST_SHIPPING" */
  code?: string | null
  /** Percent, e.g. 6 for 6%. */
  rate?: number
  description?: string | null
}

export interface CartItem {
  id: string
  created_at?: string
  title: string
  quantity: number
  unit_price: number
  /**
   * Pre-tax, PRE-discount line total. Note the "pre-discount": Medusa does not
   * net a promotion off this, it reports the saving separately in
   * `discount_subtotal`. So this is not the base the tax was charged on.
   */
  subtotal?: number
  /** Tax-exclusive discount on this line. */
  discount_subtotal?: number
  /** Tax actually charged on this line, already net of the discount above. */
  tax_total?: number
  tax_lines?: CartTaxLine[]
  thumbnail?: string
  variant?: ProductVariant
  /**
   * Medusa copies these onto the line at the moment it is added, so they are
   * the product as it was bought rather than as it is now. Returned by the
   * `*items` field set the cart is fetched with; declared here because the cart
   * page renders the product title above the variant.
   */
  product_title?: string | null
  variant_title?: string | null
  product_handle?: string | null
  product_id?: string
  /**
   * The variant this line is for. Always returned by the Store API; declared
   * here because the product page needs it to tell whether the variant on
   * screen is already in the cart, and so decide between "Add to Cart" and
   * "Go to Cart".
   */
  variant_id?: string
  /**
   * Line metadata. A Subscribe & Save line carries `metadata.subscription`
   * (see SubscriptionLineInfo) — set by the backend, never by this client.
   */
  metadata?: Record<string, unknown> | null
  /**
   * The product the line was created from, requested by getCart as
   * `items.product.metadata` alone. Only `metadata` is populated, and only the
   * MRP is read off it — see lib/cartMrp.ts.
   */
  product?: { id?: string; metadata?: Record<string, unknown> | null } | null
}

/** What `metadata.subscription` on a cart/order line says. */
export interface SubscriptionLineInfo {
  frequency_days: number
  discount_percent: number
  /** Undiscounted unit price, major units. */
  original_unit_price: number
  subscribed_unit_price: number
}

/** The subscription details of a line, or null for a one-time line. */
export const subscriptionOfLine = (
  item: { metadata?: Record<string, unknown> | null } | null | undefined,
): SubscriptionLineInfo | null => {
  const raw = item?.metadata?.subscription as Partial<SubscriptionLineInfo> | undefined
  if (!raw || typeof raw.frequency_days !== "number" || typeof raw.discount_percent !== "number") return null
  return {
    frequency_days: raw.frequency_days,
    discount_percent: raw.discount_percent,
    original_unit_price: Number(raw.original_unit_price ?? 0),
    subscribed_unit_price: Number(raw.subscribed_unit_price ?? 0),
  }
}

export interface CartPromotion {
  id?: string
  code?: string
  /**
   * True for promotions Medusa applies on its own. These are NOT coupons: they
   * have no code to enter and cannot be removed (Medusa re-adds them
   * immediately), so the UI must never offer a Remove button for one.
   */
  is_automatic?: boolean
}

/** A chosen shipping method on the cart, with its own tax lines. */
export interface CartShippingMethod {
  id?: string
  name?: string
  amount?: number
  /** Pre-tax delivery charge. */
  subtotal?: number
  tax_total?: number
  tax_lines?: CartTaxLine[]
}

export interface Cart {
  id: string
  email?: string
  /** Set once a guest cart is claimed by a logged-in customer; used to detect a stale cart left over from a different account. */
  customer_id?: string | null
  /** Set once the cart has been checked out. */
  completed_at?: string | null
  region_id?: string
  currency_code?: string
  items?: CartItem[]
  shipping_methods?: CartShippingMethod[]
  subtotal?: number
  /** PRE-promotion item total. Drives the checkout "Items" line so that
   *  Items - Discount + Delivery adds up to Total on screen. */
  original_item_total?: number
  item_total?: number
  shipping_total?: number
  discount_total?: number
  total?: number
  /*
   * Tax figures. Every `*_total` above is tax-INCLUSIVE and every `*_subtotal`
   * below is tax-exclusive, which matters a great deal in the checkout summary:
   * listing item_total as "Items" AND a GST row underneath counts the tax twice
   * and the column stops adding up. The summary uses the subtotals plus explicit
   * GST rows instead.
   */
  item_subtotal?: number
  original_item_subtotal?: number
  shipping_subtotal?: number
  /** Tax-exclusive shipping saving, e.g. from a free-delivery coupon. */
  shipping_discount_total?: number
  item_tax_total?: number
  shipping_tax_total?: number
  tax_total?: number
  /**
   * Rupees covered by credit lines — the COMBINED total of loyalty points and
   * wallet money. Already SUBTRACTED from `total` by Medusa
   * (`total = subtotal + tax - discount_subtotal - credit_line_total`), so the
   * checkout summary must show it as its own negative row or the column stops
   * adding up. In Medusa's default field set for the store cart, so no `fields`
   * parameter is needed to get it.
   *
   * DO NOT read this as "points applied". It was that when loyalty was the only
   * feature writing credit lines, and it stopped being that when the wallet
   * arrived — a cart using both reports their sum here. Use `credit_lines`
   * below, split by `reference`, whenever the two need telling apart.
   */
  credit_line_total?: number
  /**
   * The individual credit lines, so points and wallet money can be told apart.
   *
   * `reference` is "loyalty" or "wallet", matching LOYALTY_CREDIT_REFERENCE and
   * WALLET_CREDIT_REFERENCE on the backend. NOT in Medusa's default field set —
   * `getCart` asks for it explicitly, and a cart fetched some other way will
   * have it undefined, which the checkout page treats as "no lines" rather than
   * guessing from the total.
   */
  credit_lines?: CartCreditLine[]
  /**
   * The cart's payment collection and its sessions.
   *
   * Read so checkout can tell whether the WALLET is paying this cart as a real
   * payment (`provider_id === "pp_wallet_wallet"`) rather than as a credit
   * line. That has to come off the cart rather than live in React state,
   * because it must survive a reload: a stale local flag would leave a
   * reservation and a session in place while the page showed the wallet as off.
   *
   * NOT in Medusa's default field set — `getCart` asks for it explicitly.
   */
  payment_collection?: {
    id?: string
    amount?: number
    payment_sessions?: CartPaymentSession[]
  } | null
  shipping_address?: any
  promotions?: CartPromotion[]
  /**
   * Cart metadata. `gst_invoice` holds the buyer's GSTIN and registered name
   * when they have asked for a GST invoice — see updateCartGstInvoice, and
   * components/GstInvoiceField.tsx for why it lives on the cart rather than on
   * the customer.
   */
  metadata?: Record<string, unknown> | null
  /**
   * The platform fee, in rupees, lifted off the cart's fee line by
   * `separatePlatformFee`. 0 when the cart pays none. Already inside `total`.
   */
  platform_fee?: number
}

/** A payment session on the cart's collection. */
export interface CartPaymentSession {
  id: string
  /** e.g. "pp_razorpay_razorpay" or "pp_wallet_wallet". */
  provider_id: string
  amount?: number
  status?: string
  data?: Record<string, any> | null
}

/** One credit line on a cart — a slice of the total paid by something else. */
export interface CartCreditLine {
  id: string
  /** Rupees. */
  amount: number
  /** "loyalty" or "wallet". Nullable in Medusa's own model, so guard it. */
  reference: string | null
  reference_id: string | null
  /**
   * What the feature that wrote the line recorded. Loyalty puts `points` here;
   * the wallet puts `amount_paise`. Both put `cart_id`.
   */
  metadata?: Record<string, any> | null
}

/**
 * `persist` controls whether the new cart immediately becomes the stored
 * cart id. Callers building a replacement cart out of band (e.g. migrating a
 * guest cart to a signed-in account) pass `false` so a failure partway
 * through leaves the stored id pointing at the still-intact original cart,
 * not an incomplete replacement.
 */
export const createCart = async (regionId?: string, persist: boolean = true): Promise<Cart> => {
  const body: any = {}
  if (regionId) body.region_id = regionId
  const data = await apiRequest<{ cart: Cart }>("/store/carts", {
    method: "POST",
    body: JSON.stringify(body),
  })
  if (persist) await setStoredCartId(data.cart.id)
  return data.cart
}

// ---- Account cart & wishlist (shared across a signed-in customer's devices) ----
// Backend: src/api/store/customers/me/active-cart and /wishlist.

/** The account's open cart id, or null. Throws when the request itself fails. */
export const getAccountCartId = async (): Promise<string | null> => {
  const data = await apiRequest<{ cart_id: string | null }>("/store/customers/me/active-cart")
  return data.cart_id ?? null
}

export const setAccountCartId = async (cartId: string): Promise<void> => {
  await apiRequest("/store/customers/me/active-cart", {
    method: "POST",
    body: JSON.stringify({ cart_id: cartId }),
  })
}

/** Attaches a guest cart to the signed-in customer (Medusa's own route). */
export const attachCartToCustomer = async (cartId: string): Promise<void> => {
  await apiRequest(`/store/carts/${cartId}/customer`, { method: "POST", body: "{}" })
}

export const getAccountWishlist = async (): Promise<string[]> => {
  const data = await apiRequest<{ product_ids: string[] }>("/store/customers/me/wishlist")
  return data.product_ids ?? []
}

export const changeAccountWishlist = async (change: {
  add?: string[]
  remove?: string[]
}): Promise<string[]> => {
  const data = await apiRequest<{ product_ids: string[] }>("/store/customers/me/wishlist", {
    method: "POST",
    body: JSON.stringify(change),
  })
  return data.product_ids ?? []
}

export const getCart = async (cartId: string): Promise<Cart | null> => {
  try {
    const data = await apiRequest<{ cart: Cart }>(
      /*
       * `*credit_lines` is asked for explicitly because it is NOT in Medusa's
       * default field set for the store cart, and the checkout page needs the
       * individual lines to tell loyalty points from wallet money — the
       * `credit_line_total` that IS in the default set is their sum and cannot
       * be split back apart.
       *
       * `+items.product.metadata` is asked for for a related reason: the MRP a
       * product is discounted from lives in that metadata (see getMrp in
       * lib/productFacets.ts), and without it the cart cannot show the saving
       * the product page already shows.
       *
       * THE LEADING `+` IS LOAD-BEARING AND MUST NOT BE DROPPED. Written as a
       * bare `items.product.metadata`, Medusa treats the nested path as an
       * explicit selection rather than an addition to the default one, and
       * silently stops computing the cart's totals: `item_subtotal`, `total`,
       * `tax_total` and every line's `subtotal` and `discount_subtotal` all come
       * back null. The cart still renders — it renders ₹0.00 for the subtotal
       * and ₹0.00 for the Total, with the line prices correct above them, which
       * reads as a pricing bug rather than as a bad query. The `+` prefix adds
       * the field and leaves the defaults, and the totals survive.
       */
      `/store/carts/${cartId}${CART_FIELDS}`,
    )
    return data.cart || null
  } catch (e) {
    return null
  }
}

/** getCart's field set, also sent on line-item mutations so their reply carries promotions and per-line discounts (QA BUG-06). */
const CART_FIELDS = "?fields=*items,+items.product.metadata,*shipping_methods,*region,*promotions,*credit_lines,*payment_collection.payment_sessions"

export const addToCart = async (
  cartId: string,
  variantId: string,
  quantity: number = 1,
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(
    `/store/carts/${cartId}/line-items${CART_FIELDS}`,
    {
      method: "POST",
      body: JSON.stringify({ variant_id: variantId, quantity }),
    },
  )
  return data.cart
}

export const updateCartItem = async (
  cartId: string,
  lineItemId: string,
  quantity: number,
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(
    `/store/carts/${cartId}/line-items/${lineItemId}${CART_FIELDS}`,
    {
      method: "POST",
      body: JSON.stringify({ quantity }),
    },
  )
  return data.cart
}

/**
 * Removes ONE line item from the cart.
 *
 * Medusa's DELETE /store/carts/:id/line-items/:line_id does not answer with
 * `{ cart }` like the POST routes do — it answers with
 * `{ id, object: "line-item", deleted: true, parent: <cart> }`. Reading
 * `data.cart` off that gives `undefined`, and handing `undefined` to the cart
 * state made the whole cart render as empty after deleting a single item: it
 * looked like every item had been removed when in fact Medusa still held the
 * rest. The fix is to read `parent`.
 *
 * `data.cart` is kept as a fallback purely so this keeps working if a future
 * Medusa version normalises the shape.
 */
export const removeCartItem = async (
  cartId: string,
  lineItemId: string,
): Promise<Cart> => {
  const data = await apiRequest<{ parent?: Cart; cart?: Cart }>(
    `/store/carts/${cartId}/line-items/${lineItemId}${CART_FIELDS}`,
    { method: "DELETE" },
  )
  const cart = data.parent ?? data.cart
  if (!cart) {
    // Never return undefined: the caller would blank the cart state and the
    // page would claim the cart is empty. Refetch instead.
    const refetched = await getCart(cartId)
    if (!refetched) {
      throw new Error("Could not read the cart after removing the item.")
    }
    return refetched
  }
  return cart
}

/** An address in the shape the cart takes, for its shipping and its billing address alike. */
export type CartAddressInput = {
  first_name: string
  last_name: string
  address_1: string
  city: string
  /** State code, e.g. "MH". Drives the backend's CGST/SGST vs IGST decision. */
  province?: string
  country_code: string
  postal_code: string
  phone?: string
}

/**
 * Sets the cart's delivery address and, with it, the billing address the tax
 * invoice is "Billed to". Checkout always sends both, so switching back to
 * "same as delivery" overwrites a billing address chosen earlier. Without a
 * billing address the billing address is left as it is.
 */
export const updateCartAddress = async (
  cartId: string,
  shippingAddress: CartAddressInput,
  email?: string,
  billingAddress?: CartAddressInput,
): Promise<Cart> => {
  const body: any = { shipping_address: shippingAddress }
  if (billingAddress) body.billing_address = billingAddress
  if (email) body.email = email

  const data = await apiRequest<{ cart: Cart }>(`/store/carts/${cartId}`, {
    method: "POST",
    body: JSON.stringify(body),
  })
  return data.cart
}

/**
 * Writes ONLY the location fields the tax engine needs — country, state and
 * pincode — so the cart summary can show GST before checkout has collected a
 * full address.
 *
 * Deliberately separate from updateCartAddress rather than a looser version of
 * it. That function's signature requires a name, street and city, which is
 * correct: it is what checkout submits, and a partial address there would be an
 * address the shopper cannot be shipped to. This one is explicitly partial and
 * says so, so neither call site can drift into doing the other's job.
 *
 * See lib/useCartTaxLocation.ts for why the cart is allowed to do this at all.
 */
export const updateCartTaxLocation = async (
  cartId: string,
  location: {
    country_code: string
    /** State code, e.g. "GJ". What decides CGST + SGST versus IGST. */
    province: string
    postal_code: string
  },
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(`/store/carts/${cartId}`, {
    method: "POST",
    body: JSON.stringify({ shipping_address: location }),
  })
  return data.cart
}

/**
 * Writes the GST-invoice details onto the cart, or clears them.
 *
 * Cart metadata rather than a customer field, because the GSTIN belongs to the
 * order: the same person may buy for their company one week and for themselves
 * the next. The cart's metadata travels to the order at completion, which is
 * where the invoice generator reads it from.
 *
 * `null` clears the key rather than deleting the metadata object, so any other
 * key already on the cart survives.
 */
export const updateCartGstInvoice = async (
  cartId: string,
  details: { gstin: string; legal_name: string } | null,
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(`/store/carts/${cartId}`, {
    method: "POST",
    body: JSON.stringify({ metadata: { gst_invoice: details } }),
  })
  return data.cart
}

/**
 * Records whether the shopper agreed to a WhatsApp cart-abandonment reminder.
 *
 * WhatsApp's own Business Policy requires explicit opt-in before a Marketing-
 * category template (which CART_ABANDONED is) can be sent to a number — an
 * Utility template like order confirmation needs no such consent, but this
 * one does. Stored on the cart (not the customer) because consent is a
 * per-cart/per-checkout choice, the same way GST invoice details are, and
 * because a guest checkout has no customer record to attach it to.
 * Unchecked by default on the checkout form — this call only ever fires when
 * the shopper actively ticks the box.
 */
export const updateCartWhatsappOptIn = async (
  cartId: string,
  optedIn: boolean,
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(`/store/carts/${cartId}`, {
    method: "POST",
    body: JSON.stringify({ metadata: { whatsapp_marketing_opt_in: optedIn } }),
  })
  return data.cart
}

export interface ShippingOption {
  id: string
  name: string
  amount: number
}

/**
 * The delivery options the cart can actually use.
 *
 * Express delivery has been withdrawn from the store. It was never hardcoded
 * here — it was a `shipping_option` row Medusa returned — so the backend seed
 * no longer creates it and `remove-cod-and-express.ts` deletes it from stores
 * that already have it. This filter covers the gap between those two facts: a
 * database that has not had the removal script run against it yet would
 * otherwise keep offering Express at checkout.
 *
 * Matched on the name because the store endpoint returns no type code to match
 * on. Once every environment's database has been migrated this filter is dead
 * weight and can go.
 */
export const getShippingOptions = async (
  cartId: string,
): Promise<ShippingOption[]> => {
  try {
    const data = await apiRequest<{ shipping_options: ShippingOption[] }>(
      `/store/shipping-options?cart_id=${cartId}`,
    )
    return (data.shipping_options || []).filter(
      (o) => !/express/i.test(o.name ?? ""),
    )
  } catch (e) {
    return []
  }
}

export const addShippingMethod = async (
  cartId: string,
  optionId: string,
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(
    `/store/carts/${cartId}/shipping-methods`,
    {
      method: "POST",
      body: JSON.stringify({ option_id: optionId }),
    },
  )
  return data.cart
}

// Coupons
//
// Goes through our custom route rather than Medusa's own POST /store/carts/:id/promotions,
// because the minimum-order-value condition is enforced there. Medusa's promotion rules
// cannot express a cart-total minimum, so the backend checks it before applying.
// A rejected coupon comes back as an error with a customer-facing message.
export interface Coupon {
  code: string
  /** Short label derived from the promotion, e.g. "Free delivery". */
  title: string
  description: string
  /** Minimum pre-discount goods value required, 0 when unrestricted. */
  min_subtotal: number
  eligible: boolean
  /** How much more the customer must add to qualify; 0 when eligible. */
  shortfall: number
  /** Units required in the cart, e.g. 2 for Buy-1-Get-1; 0 when unrestricted. */
  min_items: number
  /** How many more units the customer must add; 0 when satisfied. */
  item_shortfall: number
  applied: boolean
  /**
   * What the discount acts on: "shipping_methods", "items" or "order". Used to
   * find the delivery coupon without matching on its title, so the homepage and
   * cart advertise whatever delivery coupon exists in Medusa rather than a
   * hardcoded code.
   */
  target_type?: string | null
}

/**
 * Lists the coupons the customer can pick from. Passing the cart id makes the
 * backend compute per-cart eligibility, so the list can show "Add ₹201 more"
 * instead of failing only after the customer taps Apply.
 */
export const getCoupons = async (cartId?: string): Promise<Coupon[]> => {
  try {
    const qs = cartId ? `?cart_id=${encodeURIComponent(cartId)}` : ""
    const data = await apiRequest<{ coupons: Coupon[] }>(`/store/coupons${qs}`)
    return data.coupons || []
  } catch (e) {
    console.log("Error fetching coupons:", e)
    return []
  }
}

/** First-order codes (e.g. FIRST2) that the backend refuses with its generic "does not apply" message. */
const firstUserCouponError = (code: string, e: unknown): unknown => {
  const err = e as { message?: string }
  if (/^FIRST/i.test(code.trim()) && /does not apply to the items/i.test(err?.message ?? "")) {
    err.message = "This coupon is valid for first users only."
  }
  return e
}

export const applyCoupon = async (
  cartId: string,
  code: string,
): Promise<Cart> => {
  try {
    const data = await apiRequest<{ cart: Cart }>(
      `/store/carts/${cartId}/apply-coupon`,
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
    )
    return data.cart
  } catch (e) {
    throw firstUserCouponError(code, e)
  }
}

/** Marks the backend's platform fee line (backend src/lib/platform-fee.ts). */
const PLATFORM_FEE_LINE_KEY = "kudlz_platform_fee"

/** The platform fee line: no variant, the backend's marker. Never a product line. */
export const isPlatformFeeLine = (item: Pick<CartItem, "variant_id" | "metadata">): boolean =>
  !item.variant_id && item.metadata?.[PLATFORM_FEE_LINE_KEY] === true

type WithPlatformFee = {
  items?: CartItem[]
  item_subtotal?: number
  item_total?: number
  original_item_subtotal?: number
  original_item_total?: number
  platform_fee?: number
}

/**
 * A cart or order as the pages show it: the platform fee line taken out of
 * `items` and out of the item totals, and kept as `platform_fee`. The fee is a
 * line item to Medusa only so it reaches the total; on screen it is its own
 * row, never a product, never counted in the bag, never part of "Items".
 * `total` is untouched — it is what the customer pays, fee included.
 */
export const separatePlatformFee = <T extends WithPlatformFee>(record: T): T => {
  const fees = (record.items ?? []).filter(isPlatformFeeLine)
  if (!fees.length) return record.platform_fee === undefined ? { ...record, platform_fee: 0 } : record
  const fee = fees.reduce((sum, item) => sum + Number(item.unit_price ?? 0) * Number(item.quantity ?? 0), 0)
  const less = (value: number | undefined) => (typeof value === "number" ? Math.max(0, value - fee) : value)
  return {
    ...record,
    items: (record.items ?? []).filter((item) => !isPlatformFeeLine(item)),
    item_subtotal: less(record.item_subtotal),
    item_total: less(record.item_total),
    original_item_subtotal: less(record.original_item_subtotal),
    original_item_total: less(record.original_item_total),
    platform_fee: fee,
  }
}

/**
 * Brings the cart's platform fee in line with the backend's setting: adds it,
 * updates it, or takes it off a cart with no products. The amount is decided
 * server-side (admin → Pricing → Settings). True when the cart changed and
 * should be re-read.
 */
export const ensurePlatformFee = async (cartId: string): Promise<boolean> => {
  const data = await apiRequest<{ changed?: boolean }>(`/store/carts/${cartId}/platform-fee`, { method: "POST" })
  return Boolean(data.changed)
}

/**
 * The store's delivery rule for this cart (backend
 * src/api/store/carts/[id]/delivery-summary): free delivery from the threshold
 * set in Admin › Pricing › Settings, the fee below it. The same numbers Medusa
 * charges at checkout, so the cart can show them before a delivery method is
 * picked. `applies: false` for carts outside the KUDLZ channel.
 */
export interface DeliverySummary {
  applies: boolean
  cart_value_incl_gst?: number
  free_delivery_threshold?: number
  delivery_fee_incl_gst?: number
  amount_to_free_delivery?: number
  /** The platform fee charged per order (not part of the cart value above). */
  platform_fee?: number
}

export const getDeliverySummary = async (cartId: string): Promise<DeliverySummary | null> => {
  try {
    return await apiRequest<DeliverySummary>(`/store/carts/${cartId}/delivery-summary`)
  } catch (e) {
    console.log("Error fetching delivery summary:", e)
    return null
  }
}

export const removeCoupon = async (
  cartId: string,
  code: string,
): Promise<Cart> => {
  const data = await apiRequest<{ cart: Cart }>(
    `/store/carts/${cartId}/apply-coupon?code=${encodeURIComponent(code)}`,
    { method: "DELETE" },
  )
  return data.cart
}

// Loyalty points
//
// Backed by our own `loyalty` Medusa module
// (apps/backend/src/modules/loyalty). Balances are scoped to customer + sales
// channel, so these endpoints always return KUDLZ points and never Charwaha's —
// the publishable key decides, and apiRequest sends it on every call.
//
// The program's rules (what a point is worth, the minimum that can be spent)
// come down with the balance rather than being duplicated here, so changing the
// minimum is a backend change and this app follows without a redeploy.

export interface LoyaltySummary {
  /** Points the customer owns. */
  balance: number
  /** Rupee value of `balance`. */
  value: number
  /** Points spendable right now — balance less anything another open checkout holds. */
  available_points: number
  available_value: number
  /** Points a different in-progress checkout is holding, 0 when none. */
  reserved_points: number
  /** Rupees one point is worth. */
  point_value: number
  /** Fewest points that may be spent on one order. */
  min_points: number
  /** Rupees that must stay payable after points, so the cap is total - this. */
  min_payable: number
  tier: string
  /** Points applied to the cart by the call that returned this, when any. */
  applied_points?: number
  applied_amount?: number
}

export type LoyaltyTransactionType =
  "earn" | "redeem" | "reverse_earn" | "reverse_redeem"

export interface LoyaltyTransaction {
  id: string
  type: LoyaltyTransactionType
  /** Signed: positive when points were added, negative when spent. */
  points: number
  /** The balance immediately after this movement. */
  balance_after: number
  /**
   * The order that caused the movement. The customer-facing reference is
   * derived from this id by formatOrderReference — the backend deliberately
   * does not send a formatted string, so there is only one place that decides
   * what an order is called.
   */
  order_id: string | null
  order_display_id?: number | null
  description: string | null
  created_at: string
}

/**
 * The signed-in customer's points on this storefront. Null when signed out.
 *
 * Pass the cart id at checkout. It changes nothing about which wallet is read —
 * that comes from the token and the publishable key — but it stops the cart's
 * OWN points reservation being reported as unavailable, which would otherwise
 * show a customer their points as locked by the order they are looking at.
 */
export const getLoyaltySummary = async (
  cartId?: string,
): Promise<LoyaltySummary | null> => {
  try {
    const qs = cartId ? `?cart_id=${encodeURIComponent(cartId)}` : ""
    const data = await apiRequest<{ loyalty: LoyaltySummary }>(
      `/store/loyalty/balance${qs}`,
    )
    return data.loyalty || null
  } catch (e) {
    // Signed out, or the module is not deployed yet. Either way the points card
    // should simply not render rather than break the account page.
    return null
  }
}

/** Points history, newest first. */
export const getLoyaltyHistory = async (
  limit = 50,
): Promise<LoyaltyTransaction[]> => {
  const data = await apiRequest<{ transactions: LoyaltyTransaction[] }>(
    `/store/loyalty/history?limit=${encodeURIComponent(String(limit))}`,
  )
  return data.transactions || []
}

export interface OrderLoyalty {
  /** Points this order earned. */
  earned: number
  /** Points this order spent. */
  redeemed: number
  /**
   * Whether the figures came from the ledger rather than from arithmetic.
   *
   * Points are credited by a backend subscriber on `order.placed`, which runs
   * asynchronously — so on the confirmation screen this is usually false for a
   * moment. The numbers are correct either way: the backend recomputes them
   * with the same function the subscriber uses. Not worth showing the customer.
   */
  settled: boolean
  /** Balance after this order, or null while still unsettled. */
  balance_after: number | null
  point_value: number
}

/**
 * What one order did to the customer's points — what the "Order placed" screen
 * reads to say "You earned 4 points".
 *
 * Returns null rather than throwing on failure. This is a congratulatory line
 * on a confirmation screen; an order that succeeded must never look like it
 * failed because a points lookup did.
 */
export const getOrderLoyalty = async (
  orderId: string,
): Promise<OrderLoyalty | null> => {
  try {
    const data = await apiRequest<{ loyalty: OrderLoyalty }>(
      `/store/orders/${orderId}/loyalty`,
    )
    return data.loyalty || null
  } catch (e) {
    return null
  }
}

/**
 * Spends as many points as this order can take.
 *
 * There is no amount to pass: the backend caps the spend against the balance,
 * the order value and the program minimum, because a cap the client chose
 * would be a cap a modified client could ignore. Throws with a customer-facing
 * reason when nothing can be applied.
 *
 * Safe to call repeatedly — the route rebuilds the discount from scratch each
 * time, which is how a cart edited after points were applied gets re-clamped.
 */
export const applyLoyaltyPoints = async (
  cartId: string,
): Promise<{ cart: Cart; loyalty: LoyaltySummary }> =>
  apiRequest<{ cart: Cart; loyalty: LoyaltySummary }>(
    `/store/carts/${cartId}/loyalty`,
    { method: "POST" },
  )

export const removeLoyaltyPoints = async (
  cartId: string,
): Promise<{ cart: Cart; loyalty: LoyaltySummary }> =>
  apiRequest<{ cart: Cart; loyalty: LoyaltySummary }>(
    `/store/carts/${cartId}/loyalty`,
    { method: "DELETE" },
  )

// Mega menu counts
//
// How many published products this storefront actually has behind each mega
// menu entry, so the nav can hide the entries that lead nowhere.
//
// WHY THIS IS NOT COMPUTED HERE. lib/taxonomy.ts is a transcription of a
// supplier taxonomy — around eighty Dog entries and seventy Cat ones — while
// the live catalogue is a fraction of that. Deciding which entries are real
// means counting products, and the client cannot do that: it would have to
// fetch the whole catalogue on every page load to render a nav bar, and it
// would still be wrong for products this storefront is not allowed to see. The
// backend already has the channel scoping and the published filter, so it does
// the counting.

/**
 * One category this storefront actually has products in, with the number
 * behind it — its descendants' products included.
 */
export interface MenuCategory {
  id: string
  name: string
  handle: string
  parent_category_id: string | null
  rank: number
  count: number
}

export interface MenuCounts {
  /** Subcategory slug → number of published products, per pet type. */
  counts: {
    dogs: Record<string, number>
    cats: Record<string, number>
  }
  /** Products counted in total. Zero means "nothing tagged yet", not "failed". */
  total: number
  /**
   * The real category tree, already scoped to this sales channel and stripped
   * of branches with no products. This is what the mega menu is built from;
   * `counts` above is the older, metadata-derived answer kept as the fallback
   * for a backend that has not been redeployed with the category half yet.
   *
   * Optional for exactly that reason — an older backend omits the field, and
   * the menu must degrade to the hardcoded taxonomy rather than render empty.
   */
  categories?: MenuCategory[]
}

/**
 * Menu counts for the calling storefront, or null when the call failed.
 *
 * NULL AND ZERO MEAN DIFFERENT THINGS and the caller must treat them
 * differently. `total: 0` is a real answer — this storefront has no tagged
 * catalogue — and the menu should render as empty. `null` is a failure, and the
 * menu must then fall back to showing every entry rather than blanking a
 * working nav bar because one request lost a packet. Returning null rather than
 * throwing is what lets the layout keep rendering either way.
 */
export const getMenuCounts = async (): Promise<MenuCounts | null> => {
  try {
    /*
     * Not customer-specific — same counts for every visitor — and fetched on
     * every page via RootLayout, so caching it is what keeps that layout-wide
     * fetch from hitting Medusa on every single request.
     */
    const data = await apiRequest<MenuCounts>("/store/catalog/menu", {
      next: { revalidate: 60, tags: [MEDUSA_CATALOG_TAG] },
    })
    return data?.counts ? data : null
  } catch (e) {
    return null
  }
}

/** Lightweight list for the hourly generated storefront sitemap. */
export const getProductHandles = async (): Promise<
  Array<{ handle: string; created_at?: string }>
> => {
  try {
    const data = await apiRequest<{
      products: Array<{ handle?: string; created_at?: string }>
    }>("/store/products?fields=handle,created_at&limit=1000", {
      next: { revalidate: 3600, tags: [MEDUSA_CATALOG_TAG] },
    })
    return (data.products ?? []).filter(
      (product): product is { handle: string; created_at?: string } =>
        typeof product.handle === "string" && product.handle.length > 0,
    )
  } catch (error) {
    console.error("Error fetching product handles:", error)
    return []
  }
}

// Category pages split this list by pet after fetching, so the cap has to be
// generous enough that one pet's products cannot crowd out the other's.
const CATEGORY_PRODUCTS_LIMIT = 100

/** Priced products assigned anywhere under the requested category branch. */
export const getProductsInCategories = async (
  categoryIds: string[],
): Promise<Product[]> => {
  if (!categoryIds.length) return []

  try {
    const regionId = await getDefaultRegionId()
    const regionParam = regionId ? `&region_id=${encodeURIComponent(regionId)}` : ""
    const categoryParams = categoryIds
      .map((id) => `category_id[]=${encodeURIComponent(id)}`)
      .join("&")
    const data = await apiRequest<{ products: Product[] }>(
      `/store/products?${PRODUCT_FIELDS}&${categoryParams}&limit=${CATEGORY_PRODUCTS_LIMIT}${regionParam}`,
      { next: { revalidate: 60, tags: [MEDUSA_CATALOG_TAG] } },
    )
    return availableOnly(data.products || [])
  } catch (error) {
    console.error("Error fetching products in categories:", error)
    return []
  }
}

// Wallet
//
// Backed by our own `wallet` Medusa module (apps/backend/src/modules/wallet).
// Balances are scoped to customer + sales channel, exactly like loyalty points,
// so these endpoints always return the KUDLZ wallet and never Charwaha's — the
// publishable key decides, and apiRequest sends it on every call.
//
// TWO THINGS TO KNOW BEFORE USING ANY OF THIS.
//
// 1. AMOUNTS COME IN PAIRS. Every figure arrives twice: `balance_paise` as an
//    integer and `balance` as rupees. Render the rupee one; do arithmetic and
//    post back the paise one. That is not redundancy — the backend stores money
//    as integer paise precisely so it cannot drift, and a client that converted
//    for itself would be a second place a factor of a hundred could go wrong.
//
// 2. THE WALLET CAN PAY FOR A WHOLE ORDER. Unlike points, which are capped so
//    something stays payable, a sufficient balance takes the cart total to zero
//    and Medusa then completes the cart with NO PAYMENT SESSION AT ALL. So the
//    checkout page has to skip the payment provider and the Razorpay modal in
//    that case — see `covers_order` below and the checkout page's own note.
//
// The wallet's limits (minimum top-up, balance cap, preset buttons) come down
// with the balance rather than being duplicated here, so changing one is a
// backend change and this app follows without a redeploy.

export interface WalletSummary {
  /** Money in the wallet. */
  balance_paise: number
  balance: number

  /** Spendable right now — balance less anything another open checkout holds. */
  available_paise: number
  available: number

  /** Held by a DIFFERENT open checkout; 0 when nothing is in the way. */
  reserved_paise: number
  reserved: number

  /* The wallet's terms, for the top-up screen's own validation and copy. */
  min_topup_paise: number
  min_topup: number
  max_topup_paise: number
  max_topup: number
  max_balance_paise: number
  max_balance: number

  /** Headroom against the balance cap, so the input can be capped honestly. */
  can_add_paise: number
  can_add: number

  /** One-tap amounts, in paise. Defined by the backend so no dead button exists. */
  topup_presets_paise: number[]

  /**
   * Rupees that must stay payable after the wallet and points are applied.
   *
   * Zero, meaning the wallet may cover an order completely. Sent rather than
   * assumed so that raising it on the backend (to back the zero-total path out)
   * takes effect here without a redeploy.
   */
  min_payable_paise: number

  /**
   * Whether adding money works on this deployment at all.
   *
   * False on a backend running without Razorpay credentials, where the balance
   * is still readable and still spendable. Hide the "Add money" button rather
   * than offering one that fails on tap — a button that errors on a money screen
   * looks like a lost payment.
   */
  topup_available: boolean

  /* Set by the cart apply/remove calls only. */
  applied_paise?: number
  applied?: number
  /** True when the cart now needs no payment at all. */
  covers_order?: boolean
}

export type WalletTransactionType = "topup" | "spend" | "refund" | "adjustment" | "referral" | "referral_reversal"

export interface WalletTransaction {
  id: string
  type: WalletTransactionType
  /** Signed: positive when money came in, negative when it went out. */
  amount_paise: number
  amount: number
  /** The balance immediately after this movement. */
  balance_after_paise: number
  balance_after: number
  /**
   * The order that caused the movement. The customer-facing reference is
   * derived from this id by formatOrderReference — the backend deliberately
   * does not send a formatted string, so there is only one place that decides
   * what an order is called.
   */
  order_id: string | null
  order_display_id?: number | null
  topup_id: string | null
  description: string | null
  /**
   * On a refund only: whether this was the customer's own wallet money coming
   * back ("wallet"), or a card payment they chose to take as wallet credit
   * ("razorpay"). Worth showing, because the second was their decision.
   */
  refund_source: "wallet" | "razorpay" | null
  created_at: string
}

/**
 * One attempt to add money — including the ones that failed or were never
 * finished.
 *
 * These are NOT on the statement, because no money moved, and they are exactly
 * what a customer is looking for when they say a top-up did not arrive. A
 * `pending` row means they were charged nothing.
 */
export interface WalletTopup {
  id: string
  status: "pending" | "paid" | "failed"
  amount_paise: number
  amount: number
  currency_code: string
  razorpay_payment_id: string | null
  created_at: string
}

/**
 * The signed-in customer's wallet on this storefront. Null when signed out.
 *
 * Pass the cart id at checkout. It changes nothing about which wallet is read —
 * that comes from the token and the publishable key — but it stops the cart's
 * OWN reservation being reported as unavailable, which would otherwise show a
 * customer their money as locked by the order they are looking at.
 */
export const getWalletSummary = async (
  cartId?: string,
): Promise<WalletSummary | null> => {
  try {
    const qs = cartId ? `?cart_id=${encodeURIComponent(cartId)}` : ""
    const data = await apiRequest<{ wallet: WalletSummary }>(
      `/store/wallet/balance${qs}`,
    )
    return data.wallet || null
  } catch (e) {
    // Signed out, or the module is not deployed yet. Either way the wallet card
    // should simply not render rather than break the account page.
    return null
  }
}

/** The statement and the top-up attempts, both newest first. */
export const getWalletHistory = async (
  limit = 50,
): Promise<{ transactions: WalletTransaction[]; topups: WalletTopup[] }> => {
  const data = await apiRequest<{
    transactions: WalletTransaction[]
    topups: WalletTopup[]
  }>(`/store/wallet/history?limit=${encodeURIComponent(String(limit))}`)

  return { transactions: data.transactions || [], topups: data.topups || [] }
}

/** Everything the browser needs to open Razorpay Checkout for a top-up. */
export interface WalletTopupIntent {
  topup: { id: string; amount_paise: number; amount: number }
  razorpay: {
    key_id: string
    order_id: string
    amount_in_paise: number
    currency: string
    prefill_email: string | null
  }
}

/**
 * Starts a top-up: creates the Razorpay order to pay against.
 *
 * NOTHING IS CREDITED by this call — the customer has not paid yet. Open
 * Razorpay Checkout with what comes back, then pass the handshake to
 * `confirmWalletTopup`.
 *
 * The amount is in PAISE and is validated by the backend against the minimum,
 * the per-top-up cap and the customer's remaining headroom under the balance
 * cap. It throws with the reason, written for the customer, so show it directly
 * rather than replacing it with a generic message — "you can add ₹2,000 more
 * right now" is actionable and "invalid amount" is not.
 */
export const startWalletTopup = async (
  amountPaise: number,
): Promise<WalletTopupIntent> =>
  apiRequest<WalletTopupIntent>("/store/wallet/topup", {
    method: "POST",
    body: JSON.stringify({ amount_paise: Math.round(amountPaise) }),
  })

/**
 * Confirms a top-up with the handshake Razorpay Checkout returned.
 *
 * The backend verifies the signature and reads the payment back from Razorpay
 * before crediting anything, so nothing here is treated as proof of payment on
 * its own.
 *
 * IF THIS THROWS, THE MONEY IS NOT NECESSARILY LOST — and the wording of the
 * error says so. Razorpay also delivers a webhook for the same payment, and the
 * backend credits from whichever arrives first, so a failure here usually means
 * "not confirmed yet" rather than "not paid". Never tell the customer their
 * top-up failed on the strength of this rejection; show the message as given.
 */
export const confirmWalletTopup = async (
  topupId: string,
  handshake: { razorpay_payment_id: string; razorpay_signature: string },
): Promise<{
  topup: { id: string; status: string; credited: boolean }
  wallet: WalletSummary
}> =>
  apiRequest(`/store/wallet/topup/${topupId}/verify`, {
    method: "POST",
    body: JSON.stringify(handshake),
  })

/**
 * Pays for as much of this cart as the wallet can cover.
 *
 * There is no amount to pass: the backend caps the spend against the available
 * balance and what is still owed on the order after points, because a cap the
 * client chose would be a cap a modified client could ignore.
 *
 * Safe to call repeatedly — the route rebuilds the credit line from scratch each
 * time, which is how a cart edited after the wallet was applied gets re-clamped.
 * Throws with a customer-facing reason when nothing can be applied.
 */
export const applyWallet = async (
  cartId: string,
): Promise<{ cart: Cart; wallet: WalletSummary }> =>
  apiRequest<{ cart: Cart; wallet: WalletSummary }>(
    `/store/carts/${cartId}/wallet`,
    { method: "POST" },
  )

export const removeWallet = async (
  cartId: string,
): Promise<{ cart: Cart; wallet: WalletSummary }> =>
  apiRequest<{ cart: Cart; wallet: WalletSummary }>(
    `/store/carts/${cartId}/wallet`,
    { method: "DELETE" },
  )

/**
 * Converts a cart to being PAID FROM THE WALLET, as a real Medusa payment.
 *
 * Only possible when the balance covers the whole remaining total — Medusa 2.19
 * allows one payment per order, so a wallet payment and a Razorpay payment
 * cannot coexist. The backend refuses with the shortfall spelled out otherwise,
 * and a partly-funded order stays on `applyWallet` (a credit line) with
 * Razorpay paying the rest.
 *
 * WHAT THIS CHANGES ABOUT THE CART, and why the summary has to know: the wallet
 * credit line is REMOVED, so `cart.total` goes back up to the real figure. The
 * wallet is then a payment against that total rather than a deduction from it.
 * Render it as a payment line, not as a discount, or the column will not add up.
 *
 * Reserves the balance before creating the session, so calling this is what
 * commits the money — see the route for why that ordering matters.
 */
export const payWithWallet = async (
  cartId: string,
): Promise<{ cart: Cart; wallet: WalletSummary }> =>
  apiRequest<{ cart: Cart; wallet: WalletSummary }>(
    `/store/carts/${cartId}/wallet-payment`,
    { method: "POST" },
  )

/**
 * Abandons a wallet payment and releases the reservation.
 *
 * Safe to call when there is no wallet payment — it is a no-op, because the
 * toggle can be flipped off from a page whose cart state is seconds stale.
 */
export const cancelWalletPayment = async (
  cartId: string,
): Promise<{ wallet: WalletSummary }> =>
  apiRequest<{ wallet: WalletSummary }>(
    `/store/carts/${cartId}/wallet-payment`,
    { method: "DELETE" },
  )

/** What one order took from the wallet — for the confirmation screen. */
export interface OrderWallet {
  spent_paise: number
  spent: number
  /**
   * HOW the wallet paid, which decides how the summary must render it:
   *
   *   "payment"     — the wallet settled the whole order. `order.total` is the
   *                   real figure and has NOT been reduced, so show the wallet
   *                   as a payment against that total.
   *   "credit_line" — the wallet paid part. Medusa HAS subtracted it from
   *                   `order.total`, so show it as a deduction or the column
   *                   stops adding up.
   *   "none"        — the wallet was not used.
   *
   * Reported by the backend rather than inferred, because getting it the wrong
   * way round shows a total that is out by the wallet amount.
   */
  mode: "payment" | "credit_line" | "none"
  /**
   * Whether the debit has reached the ledger yet.
   *
   * The debit is written by a backend subscriber on `order.placed`, which runs
   * asynchronously, so this is usually false for a moment after checkout. The
   * amount is correct either way — it comes from the credit line that actually
   * reduced the total — so there is nothing here worth showing the customer.
   */
  settled: boolean
  balance_after_paise: number | null
  balance_after: number | null
}

/**
 * Returns null rather than throwing on failure. This is one line on a
 * confirmation screen; an order that succeeded must never look like it failed
 * because a wallet lookup did.
 */
export const getOrderWallet = async (
  orderId: string,
): Promise<OrderWallet | null> => {
  try {
    const data = await apiRequest<{ wallet: OrderWallet }>(
      `/store/orders/${orderId}/wallet`,
    )
    return data.wallet || null
  } catch (e) {
    return null
  }
}

// Pets
//
// Backed by our own `pet` Medusa module (apps/backend/src/modules/pet) rather
// than customer metadata, so a pet is a real queryable row. Every route derives
// the owner from the auth token, so all of these require a signed-in customer —
// apiRequest attaches the bearer token automatically.

export interface Pet {
  id: string
  name: string
  type: "dog" | "cat" | "bird" | "small_pet" | "reptile" | "other"
  gender: "male" | "female"
  avatar_url?: string | null
  breed?: string | null
  /** ISO date string, or null when the owner gave a stage/band instead. */
  birthday?: string | null
  life_stage?: "baby" | "young" | "adult" | "senior" | null
  approx_age?:
    | "under_six_months"
    | "six_to_twelve_months"
    | "one_to_two_years"
    | "three_to_five_years"
    | "five_to_seven_years"
    | "over_seven_years"
    | null
  size?: "toy" | "small" | "medium" | "large" | null
  coat_type?: "short" | "medium" | "long" | "curly" | "double" | "wire" | "hairless" | null
  coat_colour?: "black" | "white" | "brown" | "golden" | "grey" | "cream" | "tan" | "multi" | null
  allergies?: string[] | null
  /** Tri-state: true / false / null for "not answered". */
  spayed_neutered?: boolean | null
  personality?: string[] | null
  /** Doses the owner recorded, oldest first. See lib/vaccinations.ts. */
  vaccinations?: PetVaccination[] | null
  created_at?: string
}

/** One recorded dose. `vaccine` is a key from lib/vaccinations.ts, or "other". */
export interface PetVaccination {
  vaccine: string
  name: string
  /** YYYY-MM-DD */
  date: string
}

/** The fields a client may write. `id` and ownership are never client-supplied. */
export type PetDraft = Omit<Pet, "id" | "created_at">

export const getPets = async (): Promise<Pet[]> => {
  try {
    const data = await apiRequest<{ pets: Pet[] }>("/store/pets")
    return data.pets || []
  } catch (e) {
    console.log("Error fetching pets:", e)
    return []
  }
}

/**
 * Errors are rethrown rather than swallowed, unlike getPets. A failed read can
 * degrade to an empty list, but a failed save must reach the customer — quietly
 * returning null would show a success state for a pet that was never stored.
 */
export const createPet = async (draft: PetDraft): Promise<Pet> => {
  const data = await apiRequest<{ pet: Pet }>("/store/pets", {
    method: "POST",
    body: JSON.stringify(draft),
  })
  return data.pet
}

/**
 * Partial update: only the keys present in `changes` are written, so a form
 * that renders a subset of fields cannot blank the rest.
 */
export const updatePet = async (
  petId: string,
  changes: Partial<PetDraft>,
): Promise<Pet> => {
  const data = await apiRequest<{ pet: Pet }>(`/store/pets/${petId}`, {
    method: "POST",
    body: JSON.stringify(changes),
  })
  return data.pet
}

/**
 * Uploads a pet photo and returns its public URL.
 *
 * Sends base64 JSON rather than multipart because the backend route takes it
 * that way — see the note there about avoiding multer for a single endpoint.
 * FileReader gives us a data URL; the route accepts that form directly.
 */
export const uploadPetAvatar = async (file: File): Promise<string> => {
  const content = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Could not read that file."))
    reader.readAsDataURL(file)
  })

  const data = await apiRequest<{ url: string }>(
    "/store/pets/avatar",
    { method: "POST", body: JSON.stringify({ content }) },
    UPLOAD_BASE_URL,
  )
  return data.url
}

export const deletePet = async (petId: string): Promise<void> => {
  await apiRequest(`/store/pets/${petId}`, { method: "DELETE" })
}

// Pet Passport — records, reminders and documents for one pet.
// Validation lives in apps/backend/src/api/store/pets/care-validation.ts.

export type PetRecordKind =
  | "vaccination" | "checkup" | "consultation" | "condition" | "allergy"
  | "prescription" | "medication" | "supplement" | "weight" | "diet" | "grooming"

export interface PetRecord {
  id: string
  pet_id: string
  kind: PetRecordKind
  title: string
  /** ISO; a calendar day is midnight UTC. */
  date: string
  end_date: string | null
  status: "active" | "completed" | "discontinued" | null
  vet_name: string | null
  clinic: string | null
  notes: string | null
  details: Record<string, any> | null
  created_at: string
}

export type PetRecordInput = Partial<Omit<PetRecord, "id" | "pet_id" | "created_at">>

export type ReminderCategory =
  | "vaccination" | "booster" | "deworming" | "checkup" | "vet_appointment"
  | "medication" | "supplement" | "food_refill" | "grooming" | "dental" | "tick_flea" | "other"
export type ReminderRepeat = "none" | "daily" | "weekly" | "monthly" | "yearly"

export interface PetReminder {
  id: string
  pet_id: string
  record_id: string | null
  category: ReminderCategory
  title: string
  due_at: string
  repeat: ReminderRepeat
  repeat_every: number
  status: "active" | "completed" | "paused"
  notify_email: boolean
  notify_whatsapp: boolean
  notified_at: string | null
}

export type PetReminderInput = Partial<Pick<PetReminder,
  "category" | "title" | "due_at" | "repeat" | "repeat_every" | "notify_email" | "notify_whatsapp" | "record_id">> & {
  status?: "active" | "paused"
}

export interface PetReminderEvent {
  id: string
  reminder_id: string
  action: "completed" | "missed" | "snoozed" | "rescheduled" | "notified"
  due_at: string
  next_due_at: string | null
  channel: string | null
  created_at: string
}

export interface PetDocument {
  id: string
  record_id: string | null
  kind: "report" | "prescription" | "certificate" | "invoice" | "other"
  title: string
  mime_type: string
  size_bytes: number
  created_at: string
}

export interface PetPassport {
  pet: Pet
  records: PetRecord[]
  reminders: PetReminder[]
  history: PetReminderEvent[]
  documents: PetDocument[]
}

export const getPetPassport = (petId: string) =>
  apiRequest<PetPassport>(`/store/pets/${petId}/passport`)

export const createPetRecord = async (petId: string, input: PetRecordInput) =>
  (await apiRequest<{ record: PetRecord }>(`/store/pets/${petId}/records`, { method: "POST", body: JSON.stringify(input) })).record

export const updatePetRecord = async (petId: string, recordId: string, input: PetRecordInput) =>
  (await apiRequest<{ record: PetRecord }>(`/store/pets/${petId}/records/${recordId}`, { method: "POST", body: JSON.stringify(input) })).record

export const deletePetRecord = async (petId: string, recordId: string) => {
  await apiRequest(`/store/pets/${petId}/records/${recordId}`, { method: "DELETE" })
}

/** Every live reminder across the customer's pets, soonest first. */
export const getAllPetReminders = async () =>
  (await apiRequest<{ reminders: PetReminder[] }>("/store/pets/reminders")).reminders

export const createPetReminder = async (petId: string, input: PetReminderInput) =>
  (await apiRequest<{ reminder: PetReminder }>(`/store/pets/${petId}/reminders`, { method: "POST", body: JSON.stringify(input) })).reminder

export const updatePetReminder = async (petId: string, reminderId: string, input: PetReminderInput) =>
  (await apiRequest<{ reminder: PetReminder }>(`/store/pets/${petId}/reminders/${reminderId}`, { method: "POST", body: JSON.stringify(input) })).reminder

export const deletePetReminder = async (petId: string, reminderId: string) => {
  await apiRequest(`/store/pets/${petId}/reminders/${reminderId}`, { method: "DELETE" })
}

export type ReminderAction =
  | { action: "complete" }
  | { action: "snooze"; hours: number }
  | { action: "reschedule"; due_at: string }

export const actOnPetReminder = async (petId: string, reminderId: string, action: ReminderAction) =>
  (await apiRequest<{ reminder: PetReminder }>(`/store/pets/${petId}/reminders/${reminderId}/actions`, { method: "POST", body: JSON.stringify(action) })).reminder

export const uploadPetDocument = async (
  petId: string,
  file: File,
  meta: { title: string; kind: PetDocument["kind"]; record_id?: string | null },
) => {
  const content = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Could not read that file."))
    reader.readAsDataURL(file)
  })
  return (await apiRequest<{ document: PetDocument }>(
    `/store/pets/${petId}/documents`,
    { method: "POST", body: JSON.stringify({ ...meta, content }) },
    UPLOAD_BASE_URL,
  )).document
}

/** Opens a private document in a new tab, via a blob URL (the route needs the bearer token). */
export const openPetDocument = async (petId: string, documentId: string) => {
  // Opened before the await so the browser treats it as a user-initiated popup.
  const tab = window.open("", "_blank")
  try {
    const { document: doc } = await apiRequest<{ document: PetDocument & { content: string } }>(
      `/store/pets/${petId}/documents/${documentId}`,
    )
    const bytes = Uint8Array.from(atob(doc.content), (c) => c.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([bytes], { type: doc.mime_type }))
    if (tab) tab.location.href = url
    else window.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e) {
    tab?.close()
    throw e
  }
}

/** Saves a private document to the device under its own name, via a blob URL (the route needs the bearer token). */
export const downloadPetDocument = async (petId: string, documentId: string) => {
  const { document: doc } = await apiRequest<{ document: PetDocument & { content: string } }>(
    `/store/pets/${petId}/documents/${documentId}`,
  )
  const bytes = Uint8Array.from(atob(doc.content), (c) => c.charCodeAt(0))
  const url = URL.createObjectURL(new Blob([bytes], { type: doc.mime_type }))
  const ext = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[doc.mime_type] ?? "bin"
  const a = document.createElement("a")
  a.href = url
  a.download = `${doc.title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "document"}.${ext}`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export const deletePetDocument = async (petId: string, documentId: string) => {
  await apiRequest(`/store/pets/${petId}/documents/${documentId}`, { method: "DELETE" })
}

export interface PaymentProvider {
  id: string
  is_enabled?: boolean
}

/**
 * Payment providers enabled for the cart's region. The ids are Medusa's own, e.g.
 * "pp_razorpay_razorpay". The checkout filters this list down to Razorpay: the
 * built-in manual provider, "pp_system_default", was what it rendered as "Cash
 * on Delivery", and COD has been withdrawn.
 */
export const getPaymentProviders = async (
  regionId: string,
): Promise<PaymentProvider[]> => {
  try {
    const data = await apiRequest<{ payment_providers: PaymentProvider[] }>(
      `/store/payment-providers?region_id=${encodeURIComponent(regionId)}`,
    )
    return data.payment_providers || []
  } catch (e) {
    console.log("Error fetching payment providers:", e)
    return []
  }
}

/** Everything the client needs to open Razorpay Checkout, produced by the backend. */
export interface RazorpaySession {
  razorpay_order_id: string
  key_id: string
  amount_in_paise: number
  currency: string
}

export interface PaymentSession {
  id: string
  provider_id: string
  data?: Record<string, unknown>
}

/**
 * Creates the payment collection and a session for the chosen provider, returning
 * the session so the caller can read provider-specific data off it.
 *
 * `data` is forwarded to the provider. For Razorpay it carries the completed
 * Checkout handshake on the second call, which the backend verifies before treating
 * the payment as real.
 */
export const initiatePaymentSession = async (
  cartId: string,
  providerId: string,
  data?: Record<string, unknown>,
): Promise<PaymentSession | null> => {
  const { payment_collection } = await apiRequest<{
    payment_collection: { id: string }
  }>("/store/payment-collections", {
    method: "POST",
    body: JSON.stringify({ cart_id: cartId }),
  })

  const res = await apiRequest<{
    payment_collection: { id: string; payment_sessions?: PaymentSession[] }
  }>(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    method: "POST",
    body: JSON.stringify({
      provider_id: providerId,
      ...(data ? { data } : {}),
    }),
  })

  const sessions = res.payment_collection?.payment_sessions ?? []
  return (
    sessions.find((s) => s.provider_id === providerId) ?? sessions[0] ?? null
  )
}

export const completeCart = async (
  cartId: string,
): Promise<{ type: string; order?: Order; cart?: Cart }> => {
  const data = await apiRequest<{
    type: string
    order?: Order
    cart?: Cart
  }>(`/store/carts/${cartId}/complete`, { method: "POST" })
  if (data.order) {
    await setStoredCartId(null)
    return { ...data, order: separatePlatformFee(data.order) }
  }
  return data
}

// Orders
export interface Order {
  id: string
  display_id?: number
  status: string
  fulfillment_status?: string
  payment_status?: string
  total: number
  /**
   * Medusa's order `subtotal` INCLUDES shipping — verified against a real order:
   * items 899 + shipping 199 = subtotal 1098. Rendering it as "Items Subtotal"
   * beside a separate Shipping row therefore charges shipping twice on screen.
   * Use original_item_total / item_total instead; they are items only.
   */
  subtotal?: number
  original_item_total?: number
  item_total?: number
  discount_total?: number
  shipping_total?: number
  /*
   * Tax figures, all returned by GET /store/orders/:id in Medusa's default field
   * set — no `fields` param needed. As on the cart, every `*_total` is
   * tax-INCLUSIVE and every `*_subtotal` is tax-exclusive, so the summary uses
   * the subtotals plus explicit GST rows. Listing item_total AND a GST row counts
   * the tax twice and the column stops adding up.
   *
   * Note these are NOT in the LIST endpoint's defaults (GET /store/orders returns
   * only id, status, display_id, total, currency_code, created_at and friends),
   * which is why the orders list shows a plain Total and no breakdown.
   */
  item_subtotal?: number
  original_item_subtotal?: number
  shipping_subtotal?: number
  shipping_discount_total?: number
  item_tax_total?: number
  shipping_tax_total?: number
  tax_total?: number
  /**
   * Rupees of this order covered by credit lines — wallet money and loyalty
   * points ADDED TOGETHER, not either one alone. Use `getOrderWallet` to get
   * the wallet's half exactly and take the points as the remainder; the two
   * then always add back up to this figure.
   *
   * ALREADY SUBTRACTED FROM `total`, exactly as on a cart. `order.total` is the
   * amount actually payable and paid.
   *
   * This used to carry a comment asserting the opposite — that an order's
   * `total` was gross and the charge was `total - credit_line_total`. That was
   * wrong, and it produced a real bug: the order page subtracted the credit
   * lines a second time and printed a "Paid" figure nobody had been charged.
   * Verified against three orders before correcting it:
   *
   *   #25  goods 674.25 + IGST 121.365 + shipping 199 = 994.615, less a ₹19
   *        points credit line -> total 975.615, and Razorpay captured 975.615.
   *   #26  a ₹369.22 order fully covered by a wallet credit line -> total 0.
   *   a wallet-PAYMENT order -> no credit line, total 369.22, captured 369.22.
   *
   * So credit lines belong ABOVE the total in any summary, never below it.
   *
   * In the default field set for GET /store/orders/:id, but NOT for the list
   * endpoint — which is why the orders list shows a total with no breakdown.
   */
  credit_line_total?: number
  currency_code: string
  items: CartItem[]
  /** The platform fee, lifted off its line by `separatePlatformFee`. Already inside `total`. */
  platform_fee?: number
  created_at: string
  shipping_address?: any
  /** Who the invoice is billed to. Checkout sets it on every order; older orders may have none. */
  billing_address?: any
  shipping_methods?: CartShippingMethod[]
}

/**
 * The customer's orders, NEWEST FIRST.
 *
 * Medusa's list endpoint returns them in its own order, which put the oldest
 * order at the top of My Orders — so the one a customer has just placed, and is
 * most likely opening the screen to check, sat at the bottom of the list.
 *
 * Sorted here rather than asked of the API on purpose. This function swallows
 * request errors and returns [], so an unsupported `order=-created_at` parameter
 * would not surface as an error — it would render as "no orders yet" on a
 * customer who has plenty. Sorting what came back cannot fail that way.
 *
 * The trade-off is that it sorts one page. There is no pagination in this UI
 * today, so every order the endpoint returns is every order shown; if a limit is
 * ever added, move the sort server-side and verify the parameter is accepted.
 */
/** `rethrow` lets a caller tell "no orders" apart from "could not load"; the default keeps the old empty-list behavior. */
export const getCustomerOrders = async ({ rethrow = false } = {}): Promise<Order[]> => {
  try {
    const data = await apiRequest<{ orders: Order[] }>("/store/orders")
    const orders = (data.orders || []).map(separatePlatformFee)

    return [...orders].sort(
      (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
    )
  } catch (e) {
    if (rethrow) throw e
    return []
  }
}

/** Where the card/UPI part of a cancelled order's money should go. */
export type RefundDestination = "original" | "wallet"

/** What the backend says it did with a cancelled order's money. */
export interface CancellationRefund {
  destination: RefundDestination
  /** Rupees sent back to the card or UPI account, 0 when none was. */
  to_original: number
  /** Rupees credited to the wallet, both halves combined. */
  to_wallet: number
  /** The part the order had paid FROM the wallet. Always returned there. */
  wallet_portion: number
  /** The part captured through Razorpay. */
  captured_portion: number
  /** True when the money is in the wallet now rather than in a week. */
  instant: boolean
}

/**
 * Cancels the customer's own order.
 *
 * Cancels rather than deletes: an order is the record of a payment, so Medusa has no
 * delete-order API and destroying one would break GST, refund and chargeback trails.
 *
 * `refundTo` decides ONE thing — where the part of the order that was captured
 * through Razorpay goes:
 *
 *   "original" (default)  back to the card or UPI account, in five to seven
 *                         working days. This is what a caller that passes
 *                         nothing gets, so existing callers are unchanged.
 *   "wallet"              credited to the store wallet immediately instead.
 *
 * It does NOT affect the part of the order paid FROM the wallet: that always
 * goes back to the wallet, because that is where it came from.
 *
 * Only offer "wallet" when the order actually has a captured payment — the
 * backend refuses it otherwise, deliberately, rather than cancelling and then
 * crediting nothing. `getOrderWallet` and the order's own totals are enough to
 * work that out; an order paid entirely from wallet and points has nothing
 * captured, as does a legacy Cash-on-Delivery order from before COD was
 * withdrawn.
 *
 * Throws with the backend's customer-facing reason (already dispatched, already
 * cancelled, nothing captured to move) so the caller can show it directly.
 */
export const cancelOrder = async (
  id: string,
  refundTo: RefundDestination = "original",
): Promise<{ order: Order | null; refund: CancellationRefund | null }> => {
  const data = await apiRequest<{
    order: Order
    refund: CancellationRefund
  }>(`/store/orders/${id}/cancel`, {
    method: "POST",
    body: JSON.stringify({ refund_to: refundTo }),
  })

  return { order: data.order ? separatePlatformFee(data.order) : null, refund: data.refund || null }
}

export const getOrderById = async (id: string): Promise<Order | null> => {
  try {
    const data = await apiRequest<{ order: Order }>(`/store/orders/${id}`)
    return data.order ? separatePlatformFee(data.order) : null
  } catch (e) {
    return null
  }
}

/** Downloads the signed-in customer's PDF tax invoice from the protected route. */
export const downloadOrderInvoice = async (id: string): Promise<void> => {
  const token = await getStoredToken()
  const response = await fetch(
    `${API_BASE_URL}/store/orders/${encodeURIComponent(id)}/invoice`,
    {
      headers: {
        ...(PUBLISHABLE_API_KEY
          ? { "x-publishable-api-key": PUBLISHABLE_API_KEY }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    },
  )

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data?.message || "The invoice could not be downloaded.")
  }

  const blobUrl = URL.createObjectURL(await response.blob())
  const link = document.createElement("a")
  link.href = blobUrl
  link.download = `Kudlz-Invoice-${id}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(blobUrl)
}

/** One parcel on its way, as the courier last reported it. */
export interface OrderShipment {
  awb_code: string | null
  courier_name: string | null
  /** Readable Shiprocket status, e.g. "IN_TRANSIT". Format with `shipmentStatusLabel`. */
  status: string | null
  status_code: number | null
  tracking_url: string | null
  pickup_scheduled_date: string | null
  /** What is in this parcel (SHP-004). Missing from an older backend. */
  items?: { title: string; quantity: number }[]
}

export interface OrderTracking {
  order_id: string
  /** False while the order is still being packed — render the waiting state, not an error. */
  has_shipment: boolean
  shipments: OrderShipment[]
  returns: Pick<OrderShipment, "awb_code" | "courier_name" | "status" | "tracking_url">[]
  actions: {
    can_cancel: boolean
    can_request_return: boolean
  }
}

/**
 * Courier tracking for one order.
 *
 * Reads the shipment rows the backend already holds — the status webhook and the
 * reconcile job keep those current between them — so this never waits on
 * Shiprocket. A tracking panel that fails because a courier API is slow would be
 * worse than one showing a status from twenty minutes ago.
 *
 * Returns null on any failure, matching the read helpers around it. An order
 * with no shipment yet is NOT a failure and comes back with `has_shipment:
 * false`, which is the normal state between placing an order and someone in the
 * warehouse creating the fulfillment.
 */
export const getOrderTracking = async (id: string): Promise<OrderTracking | null> => {
  try {
    return await apiRequest<OrderTracking>(`/store/orders/${id}/tracking`)
  } catch (e) {
    return null
  }
}

// ---- Account settings ----
//
// Port of the same block in apps/mobile-ios/src/services/api.ts, against the same
// backend routes. Each change is a separate call because each needs a different
// amount of proof: Medusa's `POST /store/customers/me` accepts only the harmless
// fields (first_name, last_name, phone, company_name, metadata). Email is
// excluded there because it doubles as the login identifier, and there is no
// store route for the password at all — so both go through dedicated backend
// routes that can demand proof first.

export type ProfileUpdate = {
  first_name?: string
  last_name?: string
  phone?: string
  company_name?: string
}

// Empty strings are sent as null rather than "": a cleared phone field should
// become absent, not a blank string that renders as an empty line.
const blankToNull = (value?: string) => {
  const trimmed = (value ?? "").trim()
  return trimmed.length ? trimmed : null
}

export const updateCustomerProfile = async (
  details: ProfileUpdate,
): Promise<Customer> => {
  const data = await apiRequest<{ customer: Customer }>("/store/customers/me", {
    method: "POST",
    body: JSON.stringify({
      first_name: blankToNull(details.first_name),
      last_name: blankToNull(details.last_name),
      // Only when given: the backend refuses a profile update that changes the
      // phone (that goes through requestPhoneChange), so an absent field must
      // stay absent rather than arrive as null and read as "clear my number".
      ...(details.phone !== undefined ? { phone: blankToNull(details.phone) } : {}),
      company_name: blankToNull(details.company_name),
    }),
  })
  return data.customer
}

// Throws with the backend's message ("Your current password is incorrect.",
// "...at least 8 characters") so the page can show it verbatim in an ErrorBanner.
export const changeCustomerPassword = async (
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  // The backend signs every other device out (PWD-006) and hands this one a
  // fresh token; the old one stops working, so it must be replaced.
  const data = await apiRequest<{ token?: string }>("/store/customers/me/password", {
    method: "POST",
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  })
  if (data?.token) await setStoredToken(data.token)
}

export interface EmailChangeRequest {
  pending_email: string
  requested_at: string
  /**
   * Whether the backend checks the code entered at the next step. Always true
   * now: the code is emailed to the new address through SES and the change is
   * applied only once it is entered.
   */
  otp_required: boolean
  expires_in_seconds: number
}

export const requestEmailChange = async (
  email: string,
): Promise<EmailChangeRequest> => {
  return apiRequest<EmailChangeRequest>("/store/customers/me/email", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
}

/**
 * Changing the account phone: a code goes to the NEW number, and the number
 * only changes once confirmPhoneChange sends that code back. A plain profile
 * update can no longer change it (the backend refuses), because the phone is
 * also how the customer signs in with an OTP.
 */
export const requestPhoneChange = async (
  phone: string,
  alternate = false,
): Promise<{ phone: string; expires_in_minutes: number; resend_after_seconds: number }> =>
  apiRequest("/store/customers/me/phone", {
    method: "POST",
    body: JSON.stringify({ phone, alternate }),
  })

// `alternate` saves a contact-only second number; the registered number is locked once set.
export const confirmPhoneChange = async (phone: string, code: string, alternate = false): Promise<void> => {
  await apiRequest("/store/customers/me/phone/confirm", {
    method: "POST",
    body: JSON.stringify({ phone, code, alternate }),
  })
}

export const cancelEmailChange = async (): Promise<void> => {
  await apiRequest("/store/customers/me/email", { method: "DELETE" })
}

// `code` is the one-time code emailed to the new address; the backend refuses
// the change without the right, unexpired, unused code.
export const confirmEmailChange = async (code?: string): Promise<Customer> => {
  const data = await apiRequest<{ customer: Customer }>(
    "/store/customers/me/email/confirm",
    {
      method: "POST",
      body: JSON.stringify({ code }),
    },
  )
  return data.customer
}

// ---- Privacy & security ----

export interface PrivacySettings {
  marketing_emails: boolean
  activity_tracking: boolean
  personalized_recommendations: boolean
}

/** What the store holds about this customer, for the "Your data" summary. */
export interface PrivacyDataSummary {
  account_created_at: string
  orders: number
  addresses: number
  pets: number
  activity_events: number
}

export const getPrivacyOverview = async (): Promise<{
  settings: PrivacySettings
  data_summary: PrivacyDataSummary
}> => {
  return apiRequest("/store/customers/me/privacy")
}

// Sends only the changed keys; the backend merges them over what is stored, so a
// stale copy of the other toggles can never overwrite a newer value.
export const updatePrivacySettings = async (
  patch: Partial<PrivacySettings>,
): Promise<PrivacySettings> => {
  const data = await apiRequest<{ settings: PrivacySettings }>(
    "/store/customers/me/privacy",
    {
      method: "POST",
      body: JSON.stringify(patch),
    },
  )
  return data.settings
}

/** Deletes this customer's browsing/purchase activity. Returns how many rows went. */
export const clearActivityHistory = async (): Promise<number> => {
  const data = await apiRequest<{ deleted: number }>(
    "/store/customers/me/privacy/activity",
    { method: "DELETE" },
  )
  return data.deleted ?? 0
}

export interface DeleteAccountResult {
  deleted: boolean
  removed: { pets: number; activity_events: number }
  /** Orders are kept as financial records — see the backend route's comment. */
  retained: { orders: number }
}

// Irreversible. The caller must log out afterwards: the stored bearer token
// still parses but no longer resolves to a customer, so every subsequent
// authenticated call would fail in a confusing way.
export const deleteCustomerAccount = async (
  password: string,
): Promise<DeleteAccountResult> => {
  return apiRequest<DeleteAccountResult>("/store/customers/me/account/delete", {
    method: "POST",
    body: JSON.stringify({ password }),
  })
}


// ---------------------------------------------------------------------------
// Referrals
// ---------------------------------------------------------------------------

export interface ReferralCode {
  /** False when the program is switched off in Medusa Admin; no other field is sent then. */
  enabled?: boolean
  code: string
  uses_count: number
  referee_points: number
  referrer_points: number
  minimum_order: number
}

export interface ReferralHistory {
  earned: number
  per_referral: number
  referrals: {
    id: string
    status: "pending" | "completed" | "reversed"
    reward: number | null
    created_at: string
  }[]
}

export const getReferralCode = () => apiRequest<ReferralCode>("/store/referrals/code")
export const getReferralHistory = () => apiRequest<ReferralHistory>("/store/referrals/history")
export const redeemReferralCode = (code: string) =>
  apiRequest<{ credited: number; already_credited: boolean }>("/store/referrals/redeem", {
    method: "POST",
    body: JSON.stringify({ code }),
  })
// ---------------------------------------------------------------------------

export type SupportStatus =
  | "Open"
  | "In Progress"
  | "Waiting for Customer"
  | "Resolved"
  | "Closed"

export type SupportPriority = "Low" | "Medium" | "High" | "Urgent"

export type SupportType =
  | "Order"
  | "Payment"
  | "Refund"
  | "Return"
  | "Delivery"
  | "Product"
  | "Booking"
  | "Provider"
  | "Account"
  | "Technical"
  | "General"
  | "Other"

export interface SupportMessage {
  id: string
  ticketId?: string
  senderType: string
  senderId?: string
  senderName?: string
  message: string
  channel?: string
  sentAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface SupportTicket {
  id: string
  ticketNumber: string
  subject: string
  description: string
  type: SupportType
  priority: SupportPriority
  status: SupportStatus
  customer?: {
    name?: string
    email?: string
    phone?: string
  }
  customerId?: string
  orderId?: string
  bookingId?: string
  providerId?: string
  refundId?: string
  channel?: string
  assignedTo?: string
  assignedToName?: string
  tags?: string[]
  resolution?: string
  resolvedAt?: string
  closedAt?: string
  createdAt?: string
  updatedAt?: string
  messages?: SupportMessage[]
}

export interface CreateSupportTicketInput {
  subject: string
  description: string
  type?: SupportType
  priority?: SupportPriority
  channel?: string
  customer: {
    name: string
    email?: string
    phone?: string
  }
  orderId?: string
  bookingId?: string
}

export const createSupportTicket = async (
  input: CreateSupportTicketInput
): Promise<SupportTicket> => {
  const data = await apiRequest<{ success: boolean; ticket: SupportTicket }>(
    "/store/support-tickets",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  )

  return data.ticket
}

export const replyToSupportTicket = async (id: string, message: string): Promise<SupportMessage> => {
  const data = await apiRequest<{ message: SupportMessage }>(
    `/store/support-tickets/${encodeURIComponent(id)}/messages`,
    { method: "POST", body: JSON.stringify({ message }) }
  )
  return data.message
}

export const getMySupportTickets = async (): Promise<SupportTicket[]> => {
  const data = await apiRequest<{
    tickets: SupportTicket[]
    count: number
  }>("/store/support-tickets")

  return data.tickets || []
}

export const getMySupportTicket = async (
  id: string
): Promise<SupportTicket> => {
  const data = await apiRequest<{ ticket: SupportTicket }>(
    `/store/support-tickets/${encodeURIComponent(id)}`
  )

  return data.ticket
}

/** Requests a password-reset email via Medusa's standard emailpass auth flow. Always resolves successfully -- Medusa does not reveal whether the email exists, to avoid leaking which addresses have accounts. */
export const requestPasswordReset = (email: string) =>
  apiRequest<void>("/auth/customer/emailpass/reset-password", {
    method: "POST",
    body: JSON.stringify({ identifier: email }),
  })

/**
 * Sets a new password using the single-use token from the reset email
 * (backend src/subscribers/send-password-reset-email.ts). Not through
 * apiRequest: that attaches the stored session token as the bearer, and this
 * route only accepts the reset token there.
 */
export const completePasswordReset = async (token: string, password: string): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/auth/customer/emailpass/update`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ password }),
    cache: "no-store",
  })
  if (!response.ok) {
    throw Object.assign(new Error("This reset link is invalid or has expired."), { status: response.status })
  }
}


// ---- Subscribe & Save ----
//
// Prices, discounts and mandate limits are all worked out by the backend; this
// client only ever says which variant, how many, how often, and which payment
// method. Everything below talks to routes under /store/carts/:id/subscription-*
// and /store/customers/me/subscriptions (the customer comes from the session).

export interface SubscriptionPlan {
  frequency_days: number
  discount_percent: number
}

/**
 * The plans on offer (e.g. every 30 days, save 5%), as edited in Medusa Admin.
 * With a product id, each plan carries THAT product's discount (a product can
 * override the plan's), so a PDP preview matches what the cart will charge.
 * Empty if the backend is unreachable.
 */
export const getSubscriptionPlans = async (productId?: string): Promise<SubscriptionPlan[]> => {
  try {
    const qs = productId ? `?product_id=${encodeURIComponent(productId)}` : ""
    const data = await apiRequest<{ plans: SubscriptionPlan[] }>(`/store/subscription-plans${qs}`)
    return data.plans || []
  } catch {
    return []
  }
}

/** Whether a product offers Subscribe & Save (set by an admin on the product). */
export const isSubscriptionEligible = (product: { metadata?: Record<string, unknown> | null } | null | undefined) =>
  product?.metadata?.subscription_eligible === true || product?.metadata?.subscription_eligible === "true"

/** Adds a Subscribe & Save line. Returns nothing: callers refetch the cart in its full shape. */
export const addSubscriptionItem = async (
  cartId: string,
  variantId: string,
  quantity: number,
  frequencyDays: number,
): Promise<void> => {
  await apiRequest(`/store/carts/${cartId}/subscription-items`, {
    method: "POST",
    body: JSON.stringify({ variant_id: variantId, quantity, frequency_days: frequencyDays }),
  })
}

/** Changes the frequency of every subscription line in the cart (they always share one). */
export const setCartSubscriptionFrequency = async (cartId: string, frequencyDays: number): Promise<void> => {
  await apiRequest(`/store/carts/${cartId}/subscription-frequency`, {
    method: "POST",
    body: JSON.stringify({ frequency_days: frequencyDays }),
  })
}

export interface SubscriptionPaymentSession {
  payment_session: PaymentSession
  mandate: { method: "upi" | "card"; max_amount: number; frequency: string }
}

/**
 * The Razorpay session for a cart with subscription lines: pays for the order
 * and registers the auto-pay mandate. Replaces initiatePaymentSession's first
 * call for these carts; the second (handshake) call is the usual one.
 */
export const createSubscriptionPaymentSession = (cartId: string, method: "upi" | "card") =>
  apiRequest<SubscriptionPaymentSession>(`/store/carts/${cartId}/subscription-payment-session`, {
    method: "POST",
    body: JSON.stringify({ method }),
  })

export type SubscriptionStatus = "active" | "paused" | "cancelled" | "payment_failed"

export interface SubscriptionOccurrenceView {
  id: string
  scheduled_date: string
  attempt_number: number
  status: "pending" | "processing" | "payment_pending" | "succeeded" | "failed" | "skipped" | "cancelled"
  order_id: string | null
  amount: number | null
  processed_at: string | null
  note: string | null
}

export interface SubscriptionView {
  id: string
  status: SubscriptionStatus
  frequency_days: number
  discount_percent: number
  next_order_date: string | null
  last_order_date: string | null
  /** The moment the next debit is requested — skip/edit/pause before this. */
  changes_allowed_until: string | null
  renewal_in_progress: boolean
  retry: { attempt_number: number; previous_failure: string | null; next_attempt_at: string | null } | null
  payment_method: { type: string | null; status: string | null; needs_update: boolean }
  items: {
    id: string
    product_id: string
    variant_id: string
    product_title: string
    variant_title: string | null
    thumbnail: string | null
    quantity: number
    unit_price_snapshot: number
    discount_percent: number
  }[]
  currency_code: string
  cancel_reason: string | null
  cancelled_at: string | null
  paused_at: string | null
  created_at: string
  recent_occurrences: SubscriptionOccurrenceView[]
}

type SubscriptionResponse = { subscription: SubscriptionView; message?: string }

const SUBSCRIPTIONS = "/store/customers/me/subscriptions"

export const listMySubscriptions = async (): Promise<SubscriptionView[]> => {
  const data = await apiRequest<{ subscriptions: SubscriptionView[] }>(SUBSCRIPTIONS)
  return data.subscriptions || []
}

export const updateMySubscription = (
  id: string,
  body: { frequency_days?: number; item?: { id: string; quantity?: number; variant_id?: string } },
) =>
  apiRequest<SubscriptionResponse>(`${SUBSCRIPTIONS}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })

const subscriptionAction = (id: string, action: "pause" | "resume" | "skip" | "cancel", body?: Record<string, unknown>) =>
  apiRequest<SubscriptionResponse>(`${SUBSCRIPTIONS}/${encodeURIComponent(id)}/${action}`, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  })

export const pauseMySubscription = (id: string) => subscriptionAction(id, "pause")
export const resumeMySubscription = (id: string) => subscriptionAction(id, "resume")
export const skipMySubscription = (id: string) => subscriptionAction(id, "skip")
export const cancelMySubscription = (id: string, reason?: string) =>
  subscriptionAction(id, "cancel", reason ? { reason } : undefined)

/** Checkout parameters for re-authorising a `payment_failed` subscription (₹1, refunded). */
export const startSubscriptionPaymentUpdate = (id: string, method: "upi" | "card") =>
  apiRequest<{
    checkout: {
      key_id: string
      razorpay_order_id: string
      amount: number
      currency: string
      razorpay_customer_id: string
      method: "upi" | "card"
      recurring: "1"
      max_amount_paise: number
    }
  }>(`${SUBSCRIPTIONS}/${encodeURIComponent(id)}/payment-method`, {
    method: "POST",
    body: JSON.stringify({ method }),
  })

export const verifySubscriptionPaymentUpdate = (
  id: string,
  handshake: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
) =>
  apiRequest<SubscriptionResponse>(`${SUBSCRIPTIONS}/${encodeURIComponent(id)}/payment-method/verify`, {
    method: "POST",
    body: JSON.stringify(handshake),
  })

/** The auto-pay ceiling a subscription cart would register — for the consent text. Creates nothing. */
export const getSubscriptionMandatePreview = (cartId: string) =>
  apiRequest<{ frequency_days: number; expected_renewal: number; max_amount: number | null; within_limit: boolean }>(
    `/store/carts/${cartId}/subscription-payment-session`,
  )

// Chatbot (POC)
//
// A small backend endpoint (see backend src/api/store/chatbot) that answers
// from the real product catalogue. It keyword-matches a handful of intents,
// or -- when enabled server-side -- lets a local model (Ollama) turn the
// message into search filters. Either way the reply shape is the same. See
// docs/basic-chatbot-poc.md and docs/chatbot-ai-integration.md.
export interface ChatbotProductRef {
  id: string
  title: string
  handle: string | null
  /** Raw INR price on the matched variant, or null if none is set. */
  price: number | null
}

export interface ChatbotReply {
  message: string
  products: ChatbotProductRef[]
}

/** An earlier turn, sent so Teddy understands a reply to its own question
 *  ("How old is your puppy?" → "5 weeks"). The backend keeps the last few. */
export interface ChatbotTurn {
  role: "user" | "bot"
  text: string
}

export const sendChatbotMessage = async (
  message: string,
  history: ChatbotTurn[] = []
): Promise<ChatbotReply> => {
  const body = await apiRequest<unknown>("/store/chatbot", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  })
  // A 200 with no usable text is a failure the chat can explain, not a blank bubble.
  const reply = readChatbotReply(body)
  if (!reply) throw new Error(CHATBOT_UNAVAILABLE_MESSAGE)
  return reply as ChatbotReply
}

// Product suggestions ("Don't see your product?")
export type ProductSuggestionSource = "search_dropdown" | "search_page" | "products_page"

export interface ProductSuggestionInput {
  name: string
  brand_name: string
  product_name: string
  /** Optional free text about the product (size, flavour, life stage). */
  description?: string
  /** At least one of email and phone is required; the backend enforces it too. */
  email?: string
  phone?: string
  search_term?: string
  source: ProductSuggestionSource
}

export interface ProductSuggestionResult {
  reference_id: string
  submitted_at: string
  image_url?: string | null
}

/**
 * Without `image` this is the original JSON request. With one it is multipart/form-data (signed-in customers
 * only; the server answers 401 "Sign in to attach a photo." otherwise). fetch is not given a Content-Type so
 * the browser writes the multipart boundary itself.
 */
export const submitProductSuggestion = async (
  input: ProductSuggestionInput & { image?: File | null },
): Promise<ProductSuggestionResult> => {
  const { image, ...fields } = input
  if (!image) {
    return apiRequest<ProductSuggestionResult>("/store/product-suggestions", {
      method: "POST",
      body: JSON.stringify(fields),
    })
  }

  const token = await getStoredToken()
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== "") form.append(key, String(value))
  }
  form.append("image", image)

  const response = await fetch(`${UPLOAD_BASE_URL}/store/product-suggestions`, {
    method: "POST",
    headers: {
      ...(PUBLISHABLE_API_KEY ? { "x-publishable-api-key": PUBLISHABLE_API_KEY } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  }).catch(() => null)
  if (!response) throw new Error("We couldn't reach KUDLZ. Check your connection and try again.")
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw Object.assign(
      new Error(
        data?.message ||
          (response.status === 401 ? "Sign in to attach a photo." : "Something went wrong. Please try again."),
      ),
      { status: response.status },
    )
  }
  return data as ProductSuggestionResult
}

// Community photo wall (#KUDLZCare / #KUDLZTales on the homepage's evening-walk wall)
export type CommunityHashtag = "KUDLZCare" | "KUDLZTales"

export interface CommunityPhoto {
  id: string
  image_url: string
  caption: string | null
  pet_name: string | null
  hashtag: CommunityHashtag
  created_at: string
}

/** Approved photos only; public. Any failure resolves to [] so the wall falls back to its fixed photos. */
export const getCommunityPhotos = async (limit = 24): Promise<CommunityPhoto[]> => {
  try {
    const data = await apiRequest<{ photos?: CommunityPhoto[] }>(`/store/community-photos?limit=${limit}`)
    return Array.isArray(data?.photos) ? data.photos.filter((photo) => photo && typeof photo.image_url === "string" && photo.image_url) : []
  } catch {
    return []
  }
}

/** One of the signed-in shopper's own wall photos; `status` lets the wall show "Waiting for review". */
export interface MyCommunityPhoto extends CommunityPhoto {
  status: "pending" | "approved"
}

/**
 * The signed-in shopper's own photos (pending or approved, newest first, at most 6). Same auth as
 * submitCommunityPhoto. Guests, or any failure, resolve to [] so the wall just shows the shared pool.
 */
export const getMyCommunityPhotos = async (): Promise<MyCommunityPhoto[]> => {
  const token = await getStoredToken()
  if (!token) return []
  try {
    const response = await fetch(`${API_BASE_URL}/store/community-photos/mine`, {
      headers: {
        ...(PUBLISHABLE_API_KEY ? { "x-publishable-api-key": PUBLISHABLE_API_KEY } : {}),
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    })
    if (!response.ok) return []
    const data = (await response.json().catch(() => ({}))) as { photos?: MyCommunityPhoto[] }
    return Array.isArray(data?.photos) ? data.photos.filter((photo) => photo && typeof photo.image_url === "string" && photo.image_url) : []
  } catch {
    return []
  }
}

/** Removes one of the signed-in shopper's own wall photos (pending or approved). Throws with a readable message. */
export const deleteMyCommunityPhoto = async (id: string): Promise<void> => {
  const token = await getStoredToken()
  const response = await fetch(`${API_BASE_URL}/store/community-photos/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      ...(PUBLISHABLE_API_KEY ? { "x-publishable-api-key": PUBLISHABLE_API_KEY } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).catch(() => null)
  if (!response) throw new Error("We couldn't reach KUDLZ. Check your connection and try again.")
  if (response.ok || response.status === 404) return
  const data = await response.json().catch(() => ({}))
  throw new Error(data?.message || (response.status === 401 ? "Sign in to remove your photo." : "Something went wrong. Please try again."))
}

export interface CommunityPhotoInput {
  image: File
  hashtag: CommunityHashtag
  /** The optional story. */
  caption?: string
  pet_name?: string
}

/**
 * multipart/form-data, signed-in customers only (401 otherwise). Like submitProductSuggestion, fetch is not
 * given a Content-Type so the browser writes the multipart boundary itself. New photos start as "pending".
 */
export const submitCommunityPhoto = async (
  input: CommunityPhotoInput,
): Promise<{ photo: { id: string; status: string } }> => {
  const token = await getStoredToken()
  const form = new FormData()
  form.append("image", input.image)
  form.append("hashtag", input.hashtag)
  if (input.caption) form.append("caption", input.caption)
  if (input.pet_name) form.append("pet_name", input.pet_name)

  const response = await fetch(`${UPLOAD_BASE_URL}/store/community-photos`, {
    method: "POST",
    headers: {
      ...(PUBLISHABLE_API_KEY ? { "x-publishable-api-key": PUBLISHABLE_API_KEY } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  }).catch(() => null)
  if (!response) throw new Error("We couldn't reach KUDLZ. Check your connection and try again.")
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw Object.assign(
      new Error(
        data?.message ||
          (response.status === 401 ? "Sign in to share your pet's photo." : "Something went wrong. Please try again."),
      ),
      { status: response.status },
    )
  }
  return data as { photo: { id: string; status: string } }
}
