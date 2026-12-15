import type { Metadata } from "next"
import { getHomeChapters } from "@/lib/homeChapters"

import { getHomePage } from "@/lib/strapi"
import HomeClient from "@/components/home/HomeClient"
import JsonLd from "@/components/seo/JsonLd"
import { faqPageSchema } from "@/lib/seo/schema"
import { resolveSeason } from "@/lib/seasonal"

/**
 * Server wrapper around the client homepage. HomeClient stays "use client"
 * (cart/auth context, the hero carousel's interactivity, the products
 * effect), so metadata and JSON-LD — which Next.js can only emit from a
 * server component — live here and get passed down as props/rendered
 * alongside it instead.
 */
export async function generateMetadata(): Promise<Metadata> {
  const homePage = await getHomePage()
  const seo = homePage?.seo

  if (!seo?.metaTitle && !seo?.metaDescription) return {}

  return {
    title: seo.metaTitle,
    description: seo.metaDescription,
    keywords: seo.keywords,
    robots: seo.noIndex ? { index: false, follow: false } : undefined,
    alternates: seo.canonicalUrl ? { canonical: seo.canonicalUrl } : undefined,
    openGraph: seo.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
  }
}

export default async function Page() {
  const homePage = await getHomePage()
  const faqs = homePage?.faqs ?? []
  const chapters = await getHomeChapters(faqs)
  // Festive homepage theme (lib/seasonal). Decided here so seasonal copy is in the first HTML; ISR re-decides every 60s.
  const { season, features, intensity, campaign } = resolveSeason(new Date())

  return (
    <>
      {faqs.length > 0 && (
        <JsonLd
          data={faqPageSchema(
            faqs.map((faq) => ({ question: faq.question, answerHtml: faq.answer })),
          )}
        />
      )}
      <HomeClient seoContent={homePage?.seoContent} guides={chapters.guides} helpFaqs={chapters.helpFaqs} season={{ season, features, intensity, campaign }} />
    </>
  )
}
