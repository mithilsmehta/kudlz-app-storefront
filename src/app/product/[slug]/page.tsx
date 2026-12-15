// h1-check: expected 2 (ProductDetail's not-found and loaded states are
// mutually exclusive — only one ever renders for a given slug)

/**
 * Product detail route. The interactive parts (variant choice, quantity, add to
 * cart) live in the client component; this server wrapper exists so each product
 * page ships real per-product metadata. The app has no equivalent — a phone
 * screen is never crawled — but a website that can't be indexed isn't much of a
 * storefront, so the one addition over a literal port is made here.
 *
 * The URL segment is the product's Medusa `handle` (a stable, human-readable
 * slug), not its internal `id` — see getProductByHandle in lib/api.ts.
 */

import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import {
  getProductByHandle,
  getProductReviews,
  isVariantAvailable,
  type Product,
  type ProductReviewSummary,
} from "@/lib/api"
import { parsePet, productForPet } from "@/lib/petVariants"
import ProductDetail from "./ProductDetail"
import JsonLd from "@/components/seo/JsonLd"
import { breadcrumbListSchema, faqPageSchema, productSchema, type OfferInput } from "@/lib/seo/schema"
import { getProductSeo } from "@/lib/strapi"
import { getProductEditorial } from "@/lib/pdetail"

type Params = { params: Promise<{ slug: string }> }

/** Handles are lower-case: /product/KUDLZ-X redirects to /product/kudlz-x, anything else is a 404. */
function missingProduct(slug: string): never {
  const lower = slug.toLowerCase()
  if (lower !== slug) permanentRedirect(`/product/${encodeURIComponent(lower)}`)
  notFound()
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params

  const product = await getProductByHandle(slug)

  // Metadata resolves before the page renders, so this decides the status (QA KQA-11).
  // No loading.tsx on this route: its streamed shell would commit a 200 first.
  if (!product) missingProduct(slug)

  const productSeo = await getProductSeo(slug)
  const seo = productSeo?.seo

  return {
    title: seo?.metaTitle ? { absolute: seo.metaTitle } : product.title,
    description:
      seo?.metaDescription ||
      product.description?.slice(0, 155) ||
      `Buy ${product.title} at KUDLZ Pets.`,
    keywords: seo?.keywords,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || `/product/${slug}` },
    openGraph: {
      title: seo?.metaTitle || product.title,
      description: seo?.metaDescription || product.description?.slice(0, 155) || undefined,
      images: seo?.ogImageUrl ? [seo.ogImageUrl] : product.thumbnail ? [product.thumbnail] : undefined,
    },
  }
}

/** Root-first: Medusa returns a product's whole category chain unordered, so this sorts parents before children rather than assuming an order. */
function orderCategoryChain(categories: NonNullable<Product["categories"]>) {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const ordered: typeof categories = []
  const seen = new Set<string>()

  const addWithAncestors = (id: string) => {
    if (seen.has(id)) return
    const category = byId.get(id)
    if (!category) return
    if (category.parent_category_id && byId.has(category.parent_category_id)) {
      addWithAncestors(category.parent_category_id)
    }
    seen.add(id)
    ordered.push(category)
  }

  categories.forEach((c) => addWithAncestors(c.id))
  return ordered
}

async function ProductJsonLd({
  slug,
  product,
  faqs,
  reviews,
}: {
  slug: string
  product: Product
  faqs: { question: string; answer: string }[]
  reviews: ProductReviewSummary
}) {

  const breadcrumbItems = [
    { name: "Home", path: "/" },
    ...orderCategoryChain(product.categories ?? []).map((category) => ({
      name: category.name,
      // The id, not the handle: /products matches `?category=` against
      // category ids only and silently drops anything else.
      path: `/products?category=${encodeURIComponent(category.id)}`,
    })),
    { name: product.title, path: `/product/${slug}` },
  ]

  const offers: OfferInput[] = (product.variants ?? [])
    .filter((variant) => variant.calculated_price)
    .map((variant) => ({
      price: variant.calculated_price!.calculated_amount,
      priceCurrency: variant.calculated_price!.currency_code.toUpperCase(),
      availability: isVariantAvailable(variant) ? "InStock" : "OutOfStock",
      url: `/product/${slug}`,
    }))

  const brand =
    typeof product.metadata?.brand === "string" ? product.metadata.brand : undefined

  return (
    <JsonLd
      data={[
        breadcrumbListSchema(breadcrumbItems),
        productSchema({
          name: product.title,
          description: product.description,
          sku: product.variants?.length === 1 ? product.variants[0].sku : undefined,
          brand,
          url: `/product/${slug}`,
          images: (product.images?.map((i) => i.url) ?? []).length
            ? product.images!.map((i) => i.url)
            : product.thumbnail
              ? [product.thumbnail]
              : [],
          offers: offers.length ? offers : undefined,
          // Only ever the real, moderated backend summary.
          aggregateRating:
            reviews.count > 0
              ? { ratingValue: reviews.average_rating, reviewCount: reviews.count }
              : undefined,
        }),
        ...(faqs.length
          ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
          : []),
      ]}
    />
  )
}

export default async function ProductPage({
  params,
  searchParams,
}: Params & { searchParams: Promise<{ pet?: string | string[]; variant?: string | string[] }> }) {
  const { slug } = await params
  const query = await searchParams
  // Opened from Cats or Dogs: a product made for both pets shows that pet's
  // sizes and photo only (lib/petVariants.ts). The JSON-LD keeps the whole product.
  const pet = parsePet(query.pet)

  const [product, productSeo] = await Promise.all([
    getProductByHandle(slug),
    getProductSeo(slug),
  ])
  if (!product) missingProduct(slug)
  const faqs = productSeo?.faqs ?? []

  // Fetched once here and shared: the JSON-LD and the rating row under the
  // title both show only these real, published reviews.
  // limit matches the review list's page size (components/product/ProductReviews.tsx).
  const reviews = product ? await getProductReviews(product.id, { limit: 5 }) : null

  return (
    <>
      {product && reviews && (
        <ProductJsonLd slug={slug} product={product} faqs={faqs} reviews={reviews} />
      )}
      <ProductDetail
        slug={slug}
        editorial={getProductEditorial(product.handle || slug)}
        initialProduct={product ? productForPet(product, pet) : product}
        initialVariantId={typeof query.variant === "string" ? query.variant : undefined}
        seoContent={productSeo?.seoContent}
        faqs={faqs}
        reviewSummary={reviews}
      />
    </>
  )
}
