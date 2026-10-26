import type { Metadata } from "next"

import type { StrapiSeo } from "@/lib/strapi"

/**
 * Page metadata from a page's Strapi SEO block, with a built-in fallback.
 *
 * An editor's meta title is used as written (`absolute`), because they write
 * the whole title. The fallback title is plain, so the root layout template adds
 * the brand once ("About Us | KUDLZ") and it is never repeated.
 */
export function pageMetadata(
  seo: StrapiSeo | undefined | null,
  fallback: { title: string; description: string; path: string; image?: string }
): Metadata {
  const title = seo?.metaTitle?.trim()
  const description = seo?.metaDescription?.trim() || fallback.description
  const image = seo?.ogImageUrl || fallback.image

  return {
    title: title ? { absolute: title } : fallback.title,
    description,
    keywords: seo?.keywords || undefined,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || fallback.path },
    openGraph: {
      title: title || fallback.title,
      description,
      url: fallback.path,
      ...(image ? { images: [image] } : {}),
    },
  }
}
