import type { Metadata } from "next"
import { getOffersPage,  } from "@/lib/strapi"
import { getProducts } from "@/lib/api"
import { pageMetadata } from "@/lib/seoMetadata"
import OffersDesign from "@/components/offers/OffersPage"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getOffersPage())?.seo
  return pageMetadata(seo, {
    title: "Offers and Deals",
    description:
      "See the current Kudlz offers, coupon codes and deals on food, treats and essentials for dogs and cats.",
    path: "/offers",
  })
}

export default async function OffersPage() {
  const [page, products] = await Promise.all([getOffersPage(), getProducts()])
  const faqs = page?.faqs ?? []
  return <>
    <JsonLd data={[
      breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Offers", path: "/offers" }]),
      ...(faqs.length ? [faqPageSchema(faqs.map(f => ({ question: f.question, answerHtml: f.answer })))] : []),
    ]} />
    <OffersDesign page={page} products={products} />
    {faqs.length > 0 && <div className="wrap"><FaqSection title={page?.faqSectionTitle} faqs={faqs} /></div>}
  </>
}
