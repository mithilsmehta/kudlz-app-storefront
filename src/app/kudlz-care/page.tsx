import type { Metadata } from "next"
import { Suspense } from "react"
import JsonLd from "@/components/seo/JsonLd"
import { breadcrumbListSchema } from "@/lib/seo/schema"
import { getLearnPage } from "@/lib/strapi"
import { getArticles, articleSpecies } from "@/lib/articles"
import { CARE_SEO } from "@/lib/kudlzCareContent"
import { readingTime } from "@/lib/kudlzCare"
import CareDesign from "@/components/petopedia/CareDesign"

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getLearnPage())?.seo
  const title = seo?.metaTitle || CARE_SEO.title
  const description = seo?.metaDescription || CARE_SEO.description

  return {
    // `absolute` so the layout's "%s | Kudlz Pet Store" template does not append a second brand name.
    title: { absolute: title },
    description,
    keywords: seo?.keywords,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || "/kudlz-care" },
    openGraph: {
      title,
      description,
      url: "/kudlz-care",
      images: [seo?.ogImageUrl || "/images/hero/dog-cat.webp"],
    },
  }
}


export default async function KudlzCarePage() {
  const articles = await getArticles()
  return <>
    <JsonLd data={breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Kudlz & Care", path: "/kudlz-care" }])} />
    <Suspense fallback={<div className="p-12" role="status">Loading care guides…</div>}>
      <CareDesign guides={articles.map(a => ({ slug: a.slug, title: a.title, intro: a.excerpt ?? "", topic: a.category?.trim() ?? "Everyday care", species: articleSpecies(a), time: readingTime(a.content) }))} />
    </Suspense>
  </>
}
