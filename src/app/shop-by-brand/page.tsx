import type { Metadata } from "next"
import Link from "next/link"
import { getLiveBrandPage } from "@/lib/liveBrands"
import { getPageCopy } from "@/lib/strapi"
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

const HELP_LINKS = [
  { title: "Shop for dogs", text: "Food, treats, care & more", url: "/dog" },
  { title: "Shop for cats", text: "Food, treats, litter & more", url: "/cat" },
  { title: "Shop by need", text: "By breed, age and health", url: "/shop-by-need" },
]

export default async function ShopByBrandIndexPage() {
  const [page, t] = await Promise.all([getLiveBrandPage(), getPageCopy("shop-by-brand")])
  const title = page.pageTitle || "Shop by Brand"
  const helpLinks = page.helpLinks?.length ? page.helpLinks : HELP_LINKS
  // Reuse the server's live catalogue for reference-style packshots; no extra fetch.
  const images = Object.fromEntries(page.brands.map((brand) => {
    const product = page.productsBySlug?.[brand.slug]?.[0]
    return [brand.slug, product?.thumbnail || product?.images?.[0]?.url || ""]
  }))

  return (
    <div className={styles.page}>
      <JsonLd data={[
        breadcrumbListSchema([{ name: t("shop-by-brand.home", "Home"), path: "/" }, { name: title, path: "/shop-by-brand" }]),
        ...(page.faqs.length ? [faqPageSchema(page.faqs.map((faq) => ({ question: faq.question, answerHtml: faq.answer })))] : []),
      ]} />
      <div className={styles.wrap}>
        <header className={styles.header}>
          <Breadcrumbs items={[{ label: t("shop-by-brand.home", "Home"), href: "/" }, { label: title }]} />
          <p className={styles.kick}>{page.kicker || "Curated brands for dogs & cats"}</p>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.intro}>{page.pageIntro}</p>
        </header>
        <div id="brands">
          <BrandDirectory brands={page.brands} stats={page.stats} productCount={page.productCount} images={images} />
        </div>
        <section className={styles.also} aria-labelledby="other-ways-heading">
          <h2 id="other-ways-heading">{page.helpHeading || "Not sure which brand?"}</h2>
          <div className={styles.alsoRow}>
            {helpLinks.map((link) => (
              <Link key={link.url + link.title} href={link.url}><b>{link.title}</b>{link.text && <small>{link.text}</small>}</Link>
            ))}
          </div>
        </section>
        <FaqSection title={page.faqSectionTitle} faqs={page.faqs} />
      </div>
    </div>
  )
}
