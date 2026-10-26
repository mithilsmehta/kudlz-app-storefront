import type { Metadata } from "next"
import Link from "next/link"
import { getLiveBrandPage } from "@/lib/liveBrands"
import { pageMetadata } from "@/lib/seoMetadata"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import BrandDirectory from "@/components/brands/BrandDirectory"
import JsonLd from "@/components/seo/JsonLd"
import FaqSection from "@/components/seo/FaqSection"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import styles from "@/components/products/ShopIndex.module.css"

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getLiveBrandPage())?.seo
  return pageMetadata(seo, {
    title: "Shop by Brand",
    description: "Trusted names in pet nutrition, wellness and everyday care, all in one place.",
    path: "/shop-by-brand",
  })
}

export default async function ShopByBrandIndexPage() {
  const page = await getLiveBrandPage()
  // Reuse the server's live catalogue for reference-style packshots; no extra fetch.
  const images = Object.fromEntries(page.brands.map((brand) => {
    const product = page.productsBySlug?.[brand.slug]?.[0]
    return [brand.slug, product?.thumbnail || product?.images?.[0]?.url || ""]
  }))

  return (
    <div className={styles.page}>
      <JsonLd data={[
        breadcrumbListSchema([{ name: "Home", path: "/" }, { name: "Shop by Brand", path: "/shop-by-brand" }]),
        ...(page.faqs.length ? [faqPageSchema(page.faqs.map((faq) => ({ question: faq.question, answerHtml: faq.answer })))] : []),
      ]} />
      <div className={styles.wrap}>
        <header className={styles.header}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Shop by Brand" }]} />
          <p className={styles.kick}>Curated brands for dogs &amp; cats</p>
          <h1 className={styles.title}>Shop by Brand</h1>
          <p className={styles.intro}>Trusted names in pet nutrition, wellness and everyday care, all in one place.</p>
        </header>
        <div id="brands">
          <BrandDirectory brands={page.brands} stats={page.stats} productCount={page.productCount} images={images} />
        </div>
        <section className={styles.also} aria-labelledby="other-ways-heading">
          <h2 id="other-ways-heading">Not sure which brand?</h2>
          <div className={styles.alsoRow}>
            <Link href="/dog"><b>Shop for dogs</b><small>Food, treats, care &amp; more</small></Link>
            <Link href="/cat"><b>Shop for cats</b><small>Food, treats, litter &amp; more</small></Link>
            <Link href="/shop-by-need"><b>Shop by need</b><small>By breed, age and health</small></Link>
          </div>
        </section>
        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}
