"use client"

/**
 * Live Medusa product detail, presented in the supplied KUDLZ reference design.
 * Existing variant, stock, cart, checkout, subscription and review logic stays
 * here. The server supplies matching reference editorial copy separately from
 * commerce facts. Gallery presentations, accordion details, the facts label
 * and the mobile purchase dock reuse the same selected product and buy actions.
 */

import { usePageCopy, usePageImage } from "@/lib/useSiteContent"
import Link from "next/link"
import Image from "next/image"
import ProductGallery from "@/components/product/ProductGallery"
import ProductStickyBar from "@/components/product/ProductStickyBar"
import styles from "@/components/product/ProductDetail.module.css"
import { brandSlug } from "@/lib/brandStats"
import type { ProductEditorial } from "@/lib/pdetail"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import {
  Product,
  ProductVariant,
  ProductReviewSummary,
  SubscriptionPlan,
  getPackSiblings,
  getRestockAlertStatus,
  getSubscriptionPlans,
  isSubscriptionEligible,
  isVariantAvailable,
  maxOrderQuantity,
  recordOutOfStockView,
} from "@/lib/api"

import { formatCurrency } from "@/lib/currency"
import { getCheapestVariant, getMrp } from "@/lib/productFacets"
import {
  isStockError,
  lowStockCount,
  lowStockLabel,
  reportStockShortfall,
  stockLimitMessage,
} from "@/lib/stockLimits"

import { useAuth } from "@/context/AuthContext"
import { useCart } from "@/context/CartContext"
import { useWishlist } from "@/context/WishlistContext"

import { ShoppingBag, Heart, Check, Plus, ChevronRight, RefreshCw, Star, Truck } from "@/components/icons"

import ProductImage from "@/components/ProductImage"
import ScreenHeader from "@/components/ScreenHeader"
import ErrorBanner from "@/components/ErrorBanner"
import Breadcrumbs from "@/components/products/Breadcrumbs"

import ProductAssurances from "@/components/product/ProductAssurances"
import SubscribeAndSave from "@/components/product/SubscribeAndSave"
import ProductBuyBar from "@/components/product/ProductBuyBar"
import NotifyMeButton from "@/components/product/NotifyMeButton"
import ProductInfoSections from "@/components/product/ProductInfoSections"
import ExpandableDescription from "@/components/product/ExpandableDescription"
import PackSelector from "@/components/product/PackSelector"
import ProductPriceBlock from "@/components/product/ProductPriceBlock"
import ProductReviews from "@/components/product/ProductReviews"
import LoadWhenNear from "@/components/LoadWhenNear"
import SeoContent from "@/components/seo/SeoContent"
import FaqSection from "@/components/seo/FaqSection"
import PincodeCheck from "@/components/product/PincodeCheck"
import StarRating from "@/components/product/StarRating"

import ProductRecommendations from "@/components/recommendations/ProductRecommendations"
import FrequentlyBoughtTogether from "@/components/recommendations/FrequentlyBoughtTogether"

import { trackEvent } from "@/lib/recommendations"
import { CATEGORY_COPY, getProductDescription } from "@/lib/productDescription"
import { getProductTagLabels } from "@/lib/productTags"
import {
  buildPackSections,
  PackChoice,
  ParsedPack,
  parsePackTitle,
} from "@/lib/packOptions"
import { getBrand, getCategory, getPetType } from "@/lib/productFacets"
import {
  CATEGORY_OPTIONS,
  PET_TYPE_OPTIONS,
} from "@/components/products/filterTypes"

export default function ProductDetail({
  slug,
  initialProduct,
  initialVariantId,
  seoContent,
  faqs,
  reviewSummary,
  editorial,
}: {
  slug: string
  /**
   * Fetched server-side by page.tsx (the same call it already makes for
   * metadata/JSON-LD) and passed down so the product's real content —
   * title, price, images — ships in the initial HTML instead of behind a
   * client-side fetch. `null` means the server already confirmed this
   * handle doesn't resolve to a product, not "not fetched yet".
   */
  initialProduct: Product | null
  /** `?variant=` from the URL, so a shared or refreshed link keeps the pack the shopper picked. */
  initialVariantId?: string
  /** From Strapi's Product SEO entry for this handle, if one exists. */
  seoContent?: string
  faqs?: { question: string; answer: string }[]
  /**
   * Real, published reviews from page.tsx. The rating row renders only when
   * there is at least one; a new product shows no score rather than an
   * invented one.
   */
  reviewSummary?: ProductReviewSummary | null
  editorial?: ProductEditorial | null
}) {
  const router = useRouter()
  // the page's words and pictures from Strapi (Page Text "Shop pages"); the built-in text where a line is empty
  const t = usePageCopy("shop")
  const img = usePageImage("shop")

  const { cart, addToCart, addSubscriptionToCart, lineItemForVariant } = useCart()
  const { user } = useAuth()
  const { has, toggle } = useWishlist()

  /*
   * Subscribe & Save. Plans come from the backend (the one place the
   * frequencies and discounts are defined); the option only appears for a
   * product an admin has marked eligible.
   */
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [purchaseMode, setPurchaseMode] = useState<"one_time" | "subscription">("one_time")
  const [frequencyDays, setFrequencyDays] = useState<number | null>(null)

  const [product, setProduct] = useState<Product | null>(initialProduct)

  const defaultVariant = (p: Product) =>
    p.variants?.find((v) => v.id === initialVariantId) ?? getCheapestVariant(p)

  /* history.replaceState rather than router.replace: no server round trip, and
     Next keeps useSearchParams in sync with it. Other params (?pet=) survive. */
  const selectVariant = (variant: ProductVariant) => {
    setSelectedVariant(variant)
    const url = new URL(window.location.href)
    url.searchParams.set("variant", variant.id)
    window.history.replaceState(window.history.state, "", url)
  }

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    (initialProduct ? defaultVariant(initialProduct) : null),
  )


  const [quantity, setQuantity] = useState(1)

  const [isAdding, setIsAdding] = useState(false)

  const [isBuying, setIsBuying] = useState(false)

  const [error, setError] = useState<string | null>(null)

  /**
   * ============================================================
   * PRODUCT DATA
   * ============================================================
   *
   * No client-side fetch: page.tsx already fetched this product (it needs
   * to, for metadata and JSON-LD), so `initialProduct` is the real content
   * from the very first paint rather than a spinner that resolves after
   * hydration. This effect only re-syncs state when `slug` changes — a
   * client-side navigation between two product pages — and fires the
   * view-tracking event.
   */

  useEffect(() => {
    setProduct(initialProduct)
    setSelectedVariant((initialProduct ? defaultVariant(initialProduct) : null))

    if (initialProduct) {
      trackEvent("product_viewed", { productId: initialProduct.id })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, initialProduct])

  /*
   * Out of stock: the buy row becomes "Notify me", and opening the variant is
   * counted towards the admin's out-of-stock demand report. The backend checks
   * stock itself and counts a visitor once a day, so this fires on every
   * selection. `waitingEmail` is null until the shopper is on the list.
   */
  const outOfStock = !!selectedVariant && !isVariantAvailable(selectedVariant)
  const [waitingEmail, setWaitingEmail] = useState<string | null>(null)

  /*
   * Stock limit for the stepper. Medusa merges an add into the existing line
   * and checks the line's total, so what can still be added is the stock less
   * every unit of this variant already in the cart (one-time and Subscribe &
   * Save lines alike). Pressing "+" at the limit says why it stopped and
   * tells the backend a shopper wanted more than we had.
   */
  const stock = maxOrderQuantity(selectedVariant)
  const inCartTotal = (cart?.items ?? [])
    .filter((item) => item.variant_id === selectedVariant?.id)
    .reduce((sum, item) => sum + item.quantity, 0)
  const addable = Number.isFinite(stock) ? Math.max(0, stock - inCartTotal) : Infinity
  const lowStock = outOfStock ? null : lowStockCount(selectedVariant)
  const [limitNotice, setLimitNotice] = useState<string | null>(null)

  /* A different pack has its own stock, so start its stepper afresh. */
  useEffect(() => {
    setQuantity(1)
    setLimitNotice(null)
  }, [selectedVariant?.id])

  /* Adding to the cart lowers what is still addable; keep the stepper within it. */
  useEffect(() => {
    setQuantity((q) => Math.min(q, Math.max(1, addable)))
  }, [addable])

  const onLimitReached = () => {
    if (!selectedVariant || !Number.isFinite(stock)) return
    setLimitNotice(stockLimitMessage(stock, inCartTotal))
    void reportStockShortfall(selectedVariant.id, inCartTotal + quantity + 1, "product_page")
  }

  const changeQuantity = (next: number) => {
    setQuantity(next)
    if (next < quantity) setLimitNotice(null)
  }

  /* Medusa's own refusal (stock changed since the page loaded) in the same words. */
  const cartErrorMessage = (e: any, fallback: string) =>
    isStockError(e) && Number.isFinite(stock)
      ? stockLimitMessage(stock, inCartTotal)
      : e?.message || fallback

  useEffect(() => {
    setWaitingEmail(null)
    if (!outOfStock || !selectedVariant) return
    void recordOutOfStockView(selectedVariant.id)
    if (!user) return
    let cancelled = false
    void getRestockAlertStatus(selectedVariant.id).then((waiting) => {
      if (!cancelled && waiting) setWaitingEmail(user.email ?? "")
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outOfStock, selectedVariant?.id, user?.id])

  const subscribable = isSubscriptionEligible(product)

  useEffect(() => {
    if (!subscribable) return
    let cancelled = false
    void getSubscriptionPlans(product?.id).then((loaded) => {
      if (cancelled) return
      setPlans(loaded)
      setFrequencyDays((current) =>
        current !== null && loaded.some((p) => p.frequency_days === current) ? current : loaded[0]?.frequency_days ?? null
      )
    })
    return () => {
      cancelled = true
    }
  }, [subscribable, product?.id])

  /*
   * Other pack sizes of this product. Each pack is its own product in this
   * catalogue, so they are found by title — see lib/packOptions.ts. Only
   * fetched when this title names a pack at all.
   */
  const [packSiblings, setPackSiblings] = useState<Product[]>([])

  useEffect(() => {
    setPackSiblings([])
    if (!product || !parsePackTitle(product.title).pack) return
    let cancelled = false
    void getPackSiblings(product, (title) => {
      const parsed = parsePackTitle(title)
      return parsed.pack ? parsed.base : null
    }).then((loaded) => {
      if (!cancelled) setPackSiblings(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [product])

  const subscribing = subscribable && purchaseMode === "subscription" && frequencyDays !== null

  /**
   * Subscribe & Save is an account feature — the renewals are charged to a
   * mandate that belongs to the customer. A signed-out shopper is sent to sign
   * in and brought back here.
   */
  const requireSignInForSubscription = (): boolean => {
    if (!subscribing || user) return false
    router.push(`/login?next=${encodeURIComponent(`/product/${slug}`)}`)
    return true
  }

  const addSelected = async () => {
    if (!selectedVariant || !product) return
    if (subscribing) {
      await addSubscriptionToCart(selectedVariant.id, quantity, frequencyDays!, product.id)
    } else {
      await addToCart(selectedVariant.id, quantity, product.id)
    }
  }

  /**
   * ============================================================
   * ADD TO CART
   * ============================================================
   */

  const handleAddToCart = async () => {
    if (!selectedVariant || !product) {
      return
    }
    if (requireSignInForSubscription()) return

    setIsAdding(true)
    setError(null)

    try {
      await addSelected()
    } catch (e: any) {
      setError(cartErrorMessage(e, "Could not add item to cart"))
    } finally {
      setIsAdding(false)
    }
  }

  /**
   * ============================================================
   * BUY NOW
   * ============================================================
   *
   * The same add as above, then straight to checkout. Deliberately NOT a
   * separate express path: the line goes into the one real Medusa cart, so
   * whatever was already in there is still there at checkout rather than being
   * silently replaced by this item.
   *
   * The busy state is not cleared on success — the route change unmounts this
   * component, and resetting first would flash the idle button for a frame.
   */
  const handleBuyNow = async () => {
    if (!selectedVariant || !product) {
      return
    }

    if (requireSignInForSubscription()) return

    setIsBuying(true)
    setError(null)

    try {
      await addSelected()
      router.push("/checkout")
    } catch (e: any) {
      setError(cartErrorMessage(e, "Could not start checkout"))
      setIsBuying(false)
    }
  }

  /**
   * ============================================================
   * PRICE
   * ============================================================
   */

  /**
   * One variant's own price, or null when the catalogue has none for it.
   * Extracted so the option cards can each show their own price rather than
   * making the shopper select a size to find out what it costs.
   */
  const variantPrice = (variant: ProductVariant): string | null => {
    const calc = variant.calculated_price

    if (calc?.calculated_amount) {
      return formatCurrency(calc.calculated_amount, calc.currency_code)
    }

    const price = variant.prices?.[0]

    if (price?.amount) {
      return formatCurrency(price.amount, price.currency_code)
    }

    return null
  }

  const formatPrice = () => {
    if (!selectedVariant) {
      return t("shop.product.price-unavailable", "Price unavailable")
    }

    return variantPrice(selectedVariant) ?? t("shop.product.price-unavailable", "Price unavailable")
  }

  /**
   * ============================================================
   * PRODUCT NOT FOUND
   * ============================================================
   */

  if (!product) {
    return (
      <div
        className="
          min-h-[500px]

          bg-kudlz-bg
        "
      >
        <ScreenHeader title="Product Details" fallbackHref="/products" />

        <div
          className="
            flex
            flex-col
            items-center
            justify-center

            px-5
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

              bg-kudlz-surface
            "
          >
            <ShoppingBag
              className="
                h-7
                w-7

                text-[#7c7daa]
              "
              aria-hidden="true"
            />
          </div>

          <p
            className="
              mt-4

              font-display
              text-[22px]
              font-semibold

              text-kudlz-primary
            "
          >
            Product not found
          </p>

          <p
            className="
              mt-2

              text-[12px]

              text-[#7576a6]
            "
          >
            This product may no longer be available.
          </p>

          <Link
            href="/products"
            className="
              mt-6

              inline-flex
              items-center
              gap-1.5

              rounded-full

              bg-kudlz-primary

              px-5
              py-2.5

              text-[12px]
              font-semibold

              text-white

              transition-opacity

              hover:opacity-90
            "
          >
            Browse products
          </Link>
        </div>
      </div>
    )
  }

  /**
   * ============================================================
   * PRODUCT IMAGES
   * ============================================================
   */

  const images =
    product.images && product.images.length > 0
      ? product.images.map((image) => image.url)
      : product.thumbnail
        ? [product.thumbnail]
        : []

  /**
   * ============================================================
   * CART STATE
   * ============================================================
   *
   * Existing behavior preserved.
   *
   * If this selected variant already exists in the cart,
   * the button becomes "Go to Cart".
   */

  // A one-time line and a Subscribe & Save line of the same variant are
  // different lines; "Go to Cart" follows whichever option is selected.
  const cartLine = selectedVariant
    ? lineItemForVariant(selectedVariant.id, purchaseMode)
    : undefined

  const isInCart = Boolean(cartLine)
  const isWishlisted = has(product.id)

  /**
   * ============================================================
   * BREADCRUMB TRAIL
   * ============================================================
   *
   * Gives the detail page a way back to the filtered listing the visitor
   * likely came from (Home → Dogs/Cats → Category → this product), the same
   * pet/category facets FilterSidebar already reads off product.metadata.
   */
  const petType = getPetType(product)
  const category = getCategory(product)
  const brand = getBrand(product)
  /* Catalogue variant titles repeat the product name ("Marron / XS / Twinkle
     Tail Festive Kurta"); show only the part that tells the options apart. */
  const variantLabel = (title: string) =>
    title.replace(product.title, "").replace(/^[\s\-–|/]+|[\s\-–|/]+$/g, "") || title
  const tagLabels = getProductTagLabels(product)
  /* The brand is already the eyebrow above the title, so it is not repeated in it. */
  const displayTitle =
    brand && product.title.toLowerCase().startsWith(`${brand.toLowerCase()} `)
      ? product.title.slice(brand.length + 1)
      : product.title

  const petLabel = PET_TYPE_OPTIONS.find((o) => o.value === petType)?.label
  const categoryLabel = CATEGORY_OPTIONS.find(
    (o) => o.value === category,
  )?.label

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    petLabel
      ? { label: petLabel, href: `/products?pet=${petType}` }
      : { label: t("shop.product.crumb-products", "Products"), href: "/products" },
    ...(categoryLabel && petType
      ? [
          {
            label: categoryLabel,
            href: `/products?pet=${petType}&cat=${category}`,
          },
        ]
      : []),
    { label: product.title },
  ]

  /** More than one real option to pick between — see the tax line below. */
  const hasVariantChoice = (product.variants?.length ?? 0) > 1

  /*
   * Pack cards. Two sources, never mixed:
   *   - this product's own variants, when every variant title names a pack
   *     ("100 g" / "250 g") — choosing one sets selectedVariant in place;
   *   - otherwise sibling products whose titles differ only by pack — each
   *     card links to that product, and this product is the selected card.
   * Anything else (fashion sizes, colours) keeps the plain selector below.
   */
  const packChoiceFor = (
    variant: ProductVariant,
    pack: ParsedPack,
    href: string | null,
    current: boolean,
  ): PackChoice => ({
    variantId: variant.id,
    href,
    pack,
    amount: variant.calculated_price?.calculated_amount ?? variant.prices?.[0]?.amount ?? null,
    currencyCode: variant.calculated_price?.currency_code || variant.prices?.[0]?.currency_code || "inr",
    available: isVariantAvailable(variant),
    current,
  })

  const variantPacks = (product.variants ?? []).map((v) => parsePackTitle(v.title).pack)
  const ownPack = parsePackTitle(product.title).pack
  const packChoices: PackChoice[] =
    hasVariantChoice && variantPacks.every(Boolean)
      ? (product.variants ?? []).map((v, i) =>
          packChoiceFor(v, variantPacks[i]!, null, v.id === selectedVariant?.id),
        )
      : ownPack && selectedVariant && !hasVariantChoice && packSiblings.length
        ? [
            packChoiceFor(selectedVariant, ownPack, null, true),
            ...packSiblings.flatMap((sibling) => {
              const variant = sibling.variants?.find(isVariantAvailable) ?? sibling.variants?.[0]
              const pack = parsePackTitle(sibling.title).pack
              return variant && pack && (sibling.variants?.length ?? 0) === 1
                ? [packChoiceFor(variant, pack, `/product/${sibling.handle || sibling.id}`, false)]
                : []
            }),
          ]
        : []
  const packSections = buildPackSections(packChoices)
  const showPackSelector =
    packSections.reduce((n, section) => n + section.cards.length, 0) > 1

  /**
   * ============================================================
   * WRITTEN DETAIL
   * ============================================================
   *
   * Read off product.metadata, the same place the pet/category facets come
   * from. A section whose key the catalogue does not carry is left out by
   * ProductInfoSections rather than filled in — inventing a protein percentage
   * or a daily gram figure would put a made-up number in front of someone about
   * to feed their dog.
   */
  const metaText = (...keys: string[]): string | null => {
    for (const key of keys) {
      const value = product.metadata?.[key]
      if (typeof value === "string" && value.trim()) return value.trim()
    }

    return null
  }

  const ingredients = metaText("ingredients", "ingredient_list")
  const feedingGuide = metaText("feeding_guide", "feedingGuide", "feeding")
  const nutrition = metaText(
    "nutrition",
    "nutritional_information",
    "nutritionalInformation",
    "nutrition_facts",
  )
  const suitableFor = metaText(
    "suitable_for",
    "suitableFor",
    "suitability",
    "breedSuitability",
  )
  const howToUse = metaText("how_to_use", "howToUse", "usage", "storage")

  /**
   * Long-form copy for the description section. Mostly placeholder — the
   * catalogue's own description is one short line — see lib/productDescription.ts.
   */
  const catalogueDescription = getProductDescription({
    name: product.title,
    category,
    petNoun: petType === "dogs" ? "dog" : petType === "cats" ? "cat" : "pet",
    description: product.description,
    ingredients,
  })

  /**
   * ============================================================
   * BUY ROW
   * ============================================================
   *
   * One definition, rendered twice — in the buy box with its quantity stepper,
   * and in the pinned mobile bar without it (no room there, and the stepper in
   * the box above is the one the shopper just used).
   */

  const descriptionContent = {
    ...catalogueDescription,
    paragraphs: editorial?.about.length ? editorial.about : catalogueDescription.paragraphs,
    features: catalogueDescription.features.length ? catalogueDescription.features : editorial?.features ?? [],
    // the category's serving / care paragraph from Strapi ({pet} becomes dog, cat or pet)
    care: editorial?.care || (category && category in CATEGORY_COPY ? t(`shop.product.serve-${category}`, CATEGORY_COPY[category as keyof typeof CATEGORY_COPY]("{pet}")).replace(/{pet}/g, petType === "dogs" ? "dog" : petType === "cats" ? "cat" : "pet") : catalogueDescription.care),
  }
  const titles: Record<string, string> = { "Feeding Guidelines": "Feeding guide", "Feeding Guide": "Feeding guide", "Guaranteed Analysis": "Guaranteed analysis", "How to Use": "How to use" }
  const groups = new Map<string, string[]>()
  for (const [key, value] of editorial?.extra ?? []) {
    const title = titles[key] ?? key
    if (value.trim()) groups.set(title, [...(groups.get(title) ?? []), value])
  }
  // Live metadata wins over editorial fields when both are available.
  for (const [title, value] of [["Ingredients", ingredients], ["Nutritional information", nutrition], ["Feeding guide", feedingGuide], ["How to use", howToUse]]) {
    if (value) {
      if (title === "Nutritional information") groups.delete("Guaranteed analysis")
      groups.set(title!, [value])
    }
  }
  const detailGroups = [...groups.entries()]
  const currencyCode = selectedVariant?.calculated_price?.currency_code || selectedVariant?.prices?.[0]?.currency_code || "inr"
  const unitAmount = selectedVariant?.calculated_price?.calculated_amount ?? selectedVariant?.prices?.[0]?.amount ?? null
  const mrpAmount = getMrp(product, selectedVariant)
  const discountPct = mrpAmount && unitAmount !== null && mrpAmount > unitAmount ? Math.round((1 - unitAmount / mrpAmount) * 100) : null
  const factRows: [string, string][] = [
    ...(petLabel ? [[t("shop.product.fact-for", "For"), petLabel] as [string, string]] : []),
    ...(editorial?.specs ?? []).filter(([key]) => !/^(for|price|availability|selected option|suitable for)$/i.test(key)),
    ...(hasVariantChoice && selectedVariant?.title ? [[t("shop.product.fact-selected-option", "Selected option"), variantLabel(selectedVariant.title)] as [string, string]] : []),
    ...(suitableFor ? [[t("shop.product.fact-suitable-for", "Suitable for"), suitableFor] as [string, string]] : []),
    [t("shop.product.fact-price", "Price"), formatPrice()],
    [t("shop.product.fact-availability", "Availability"), selectedVariant ? outOfStock ? t("shop.product.out-of-stock", "Out of stock") : t("shop.product.in-stock", "In stock") : t("shop.product.unavailable", "Unavailable")],
  ]

  const wishlistButton = <button type="button" className={styles.wishlist} onClick={() => toggle(product.id)} aria-pressed={isWishlisted} aria-label={(isWishlisted ? "Remove " : "Save ") + product.title + (isWishlisted ? " from wishlist" : " to wishlist")}><Heart aria-hidden="true" /></button>

  const buyBar = (compact = false) =>
    outOfStock && selectedVariant ? (
      <div className={compact ? undefined : styles.unavailableActions}>
      <NotifyMeButton
        variantId={selectedVariant.id}
        signedIn={!!user}
        waitingEmail={waitingEmail}
        onWaiting={setWaitingEmail}
        compact={compact}
      />
      {!compact && wishlistButton}
      </div>
    ) : (
    <ProductBuyBar
      layout={compact ? "default" : "reference"}
      className={compact ? undefined : styles.buyActions}
      wishlist={compact ? undefined : wishlistButton}
      quantity={quantity}
      maxQuantity={Math.max(1, addable)}
      onQuantityChange={compact ? undefined : changeQuantity}
      onLimitReached={compact ? undefined : onLimitReached}
      onAdd={isInCart ? () => router.push("/cart") : handleAddToCart}
      onBuy={compact ? undefined : handleBuyNow}
      isAdding={isAdding}
      isBuying={isBuying}
      inCartQty={cartLine?.quantity ?? 0}
      disabled={!selectedVariant}
    />
  )

  /**
   * ============================================================
   * PAGE
   * ============================================================
   */

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.crumbs}><Breadcrumbs items={breadcrumbItems} /></div>
        <section className={styles.top} aria-label="Product overview">
          <ProductGallery key={product.id} images={images} title={product.title} pet={petType === "cats" ? "cat" : "dog"} discount={discountPct} />
          <div className={styles.buy}>
            <Link prefetch={false} href={brand ? "/shop-by-brand/" + brandSlug(brand) : "/products"} className={styles.brand}>{brand || t("shop.product.kudlz-pick", "KUDLZ pick")}<ChevronRight aria-hidden="true" /></Link>
            <h1 className={styles.title}>{displayTitle}</h1>
            {(product.subtitle || editorial?.sum) && <p className={styles.summary}>{product.subtitle || editorial?.sum}</p>}
            {(tagLabels.length > 0 || editorial?.tags.length) ? <ul className={styles.tags} aria-label="Product tags">{(tagLabels.length ? tagLabels : editorial?.tags ?? []).map((label) => <li key={label}>{label}</li>)}</ul> : null}
            {reviewSummary && reviewSummary.count > 0 && <div className={styles.rating}><StarRating rating={reviewSummary.average_rating} className="h-4 w-4" /><b>{reviewSummary.average_rating.toFixed(1)}</b><a href="#product-reviews">({reviewSummary.count.toLocaleString("en-IN")} {reviewSummary.count === 1 ? t("shop.product.rating", "rating") : t("shop.product.ratings", "ratings")})</a></div>}
            <ProductPriceBlock className={styles.price} price={formatPrice()} mrp={mrpAmount ? formatCurrency(mrpAmount, currencyCode) : null} discountPct={discountPct} note={t("shop.product.inclusive-of-taxes", "Inclusive of all taxes") + (hasVariantChoice && selectedVariant?.title ? " · " + variantLabel(selectedVariant.title) : "")} />

            {showPackSelector && <PackSelector sections={packSections} onSelectVariant={(id) => { const variant = product.variants?.find((candidate) => candidate.id === id); if (variant) selectVariant(variant) }} />}
            {!showPackSelector && hasVariantChoice && product.variants && <section className={styles.options} aria-label="Product options">
              <h2>{category === "fashion" ? t("shop.product.size", "Size") : t("shop.product.choose-option", "Choose an option")}</h2>
              <ul className={styles.optionList}>{product.variants.map((variant) => <li key={variant.id}><button type="button" aria-pressed={selectedVariant?.id === variant.id} onClick={() => selectVariant(variant)}><span>{variantLabel(variant.title || "Default")}</span>{variantPrice(variant) && <small>{variantPrice(variant)}</small>}</button></li>)}</ul>
            </section>}

            {/* Only while subscriptions are on in admin (an eligible product with active plans): it is
                the One-time vs Subscribe & Save choice, so with subscriptions off there is nothing to choose. */}
            {subscribable && plans.length > 0 && frequencyDays !== null && <div className={styles.plan}><SubscribeAndSave plans={plans} mode={purchaseMode} onModeChange={setPurchaseMode} frequencyDays={frequencyDays} onFrequencyChange={setFrequencyDays} unitPrice={unitAmount} currencyCode={currencyCode} /></div>}
            {lowStock !== null && <p className={styles.stock}>{lowStockLabel(lowStock)}</p>}
            <div id="product-purchase-actions">
              {buyBar()}
              {limitNotice && <p className={styles.limit} role="status">{limitNotice}</p>}
            </div>
            <ErrorBanner message={error} />
            <ProductAssurances className={styles.assurances} vetApproved={category !== "fashion"} delivery={<PincodeCheck className="mt-1.5" />} />
          </div>
        </section>

        {descriptionContent.features.length > 0 && <section className={styles.section}>
          <SectionTitle n={1}>{t("shop.product.the-good-stuff", "The good stuff")}</SectionTitle>
          <ol className={styles.features}>{descriptionContent.features.map((feature, index) => <li key={index}><span>{String(index + 1).padStart(2, "0")}</span><p>{feature}</p></li>)}</ol>
        </section>}

        <section className={styles.section + " " + styles.details}>
          <div>
            <SectionTitle n={descriptionContent.features.length > 0 ? 2 : 1}>{t("shop.product.about", "About this product")}</SectionTitle>
            <div className={styles.about}><ExpandableDescription key={product.id} paragraphs={descriptionContent.paragraphs} /></div>
            {detailGroups.map(([title, values]) => <details className={styles.fold} key={title}>
              <summary>{title}<Plus aria-hidden="true" /></summary>
              <div>
                {title === "Ingredients" ? <ProductInfoSections ingredients={values.join("\n")} /> : title === "Guaranteed analysis" || title === "Nutritional information" ? <ProductInfoSections nutrition={values.join("\n")} /> : title === "Feeding guide" ? <ProductInfoSections feedingGuide={values.join("\n")} /> : title === "How to use" ? <ProductInfoSections howToUse={values.join("\n")} /> : values.map((value, index) => <p key={index}>{value}</p>)}
              </div>
            </details>)}
          </div>
          <aside className={styles.label} aria-label="Product details">
            <div className={styles.labelHeading}><h3>{brand || displayTitle}</h3>{product.categories?.[0]?.name && <p>{product.categories[0].name}</p>}</div>
            <dl>{factRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            <p className={styles.labelFoot}>{t("shop.product.check-pack", "Check the product pack for complete details.")}</p>
          </aside>
        </section>

        {descriptionContent.care && <section className={styles.section + " " + styles.care}>
          {category === "food" || category === "treats" ? <Image src={petType === "cats" ? img("shop.product.serve-cat", "/images/guides/catBowl.webp") : img("shop.product.serve-dog", "/images/guides/kibbleBowl.webp")} alt="" width={300} height={240} className={styles.careImage} /> : <div className={styles.careProductImage}><ProductImage src={images[0]} alt="" sizes="220px" /></div>}
          <div><h2>{category === "fashion" ? t("shop.product.fit-care", "Fit & care") : category === "food" || category === "treats" ? t("shop.product.how-to-serve", "How to serve it") : t("shop.product.good-to-know", "Good to know")}</h2><p>{descriptionContent.care}</p>{category === "food" && <p className={styles.careTip}><Check aria-hidden="true" />{t("shop.product.switch-foods-tip", "Switch foods over five to seven days, and keep fresh water out all day.")}</p>}</div>
        </section>}

        <ul className={styles.section + " " + styles.shipping}>
          {[
            { Icon: Truck, title: t("shop.product.delivery", "Delivery"), body: t("shop.product.delivery-body", "Arrival dates depend on your pincode; check yours above. Every order can be tracked from your Orders page."), href: "/shipping-policy", action: t("shop.product.shipping-details", "Shipping details") },
            { Icon: RefreshCw, title: t("shop.product.returns", "Returns & exchange"), body: t("shop.product.returns-body", "If it arrives damaged, defective or incorrect, tell us within 24 hours of delivery for an exchange or Kudlz Wallet credit."), href: "/return-exchange", action: t("shop.product.return-policy", "Return policy") },
            { Icon: Star, title: t("shop.product.ratings-reviews", "Ratings & reviews"), body: reviewSummary && reviewSummary.count > 0 ? t("shop.product.rated", "Rated {rating} from {count} ratings.").replace("{rating}", reviewSummary.average_rating.toFixed(1)).replace("{count}", reviewSummary.count.toLocaleString("en-IN")) : t("shop.product.no-reviews-body", "No reviews yet. Tried this with your pet? Be the first to share how it went."), href: user ? "#product-reviews" : "/login?next=" + encodeURIComponent("/product/" + slug), action: user ? (reviewSummary?.count ? t("shop.product.read-reviews", "Read reviews") : t("shop.product.write-review", "Write a review")) : t("shop.product.sign-in-to-review", "Sign in to review") },
          ].map(({ Icon, title, body, href, action }) => <li key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{body}</p><Link prefetch={false} href={href}>{action}<ChevronRight aria-hidden="true" /></Link></li>)}
        </ul>

        <div id="product-reviews" className={styles.section + " " + styles.reviews}><LoadWhenNear minHeight={240}><ProductReviews productId={product.id} initial={reviewSummary} /></LoadWhenNear></div>
        <SeoContent content={seoContent} />
        <FaqSection faqs={faqs ?? []} />
        <div className={styles.recommendations}><LoadWhenNear><FrequentlyBoughtTogether productId={product.id} /><ProductRecommendations productId={product.id} title={t("shop.product.you-may-also-like", "You may also like")} /></LoadWhenNear></div>
      </div>
      <ProductStickyBar key={product.id} title={displayTitle} price={unitAmount !== null ? formatCurrency(unitAmount * quantity, currencyCode) : formatPrice()}>{buyBar(true)}</ProductStickyBar>
    </div>
  )
}

function SectionTitle({ n, children }: { n: number; children: React.ReactNode }) {
  return <h2 className={styles.sectionTitle}><span>{String(n).padStart(2, "0")}</span>{children}</h2>
}
