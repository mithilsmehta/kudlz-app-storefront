/**
 * ============================================================
 * /dog AND /cat — THE SERVER HALF OF ONE STORE PAGE
 * ============================================================
 *
 * PetDepartmentPage is the UI both stores share; this is everything around it
 * that the two routes also share: Strapi's Category SEO entry (metadata, SEO
 * copy, FAQs), the breadcrumb and FAQ JSON-LD, and resolving the department's
 * editorial content. app/dog/page.tsx and app/cat/page.tsx are one line each
 * on top of this, so the two stores' SEO cannot drift apart.
 *
 * Only the words differ per pet, and they live in STORES below.
 *
 * Editorial content — the Dogs/Cats entry in Strapi, plus the life stages and
 * guides it borrows from Kudlz & Care — is resolved here on the server, so it
 * is in the first HTML. Products are the live Medusa catalogue's and load in
 * the browser. lib/petDepartment.ts says which CMS field feeds which section
 * and what each falls back to.
 *
 * The fonts are scoped to this page via CSS variables on the wrapper below;
 * the rest of the storefront keeps its own pairing.
 */

import type { Metadata } from "next"

import { bodyFont as body, displayFont as display } from "@/lib/fonts"
import PetStorePage from "@/components/zip-reference/PetStore"
import JsonLd from "@/components/seo/JsonLd"
import type { DepartmentPet } from "@/lib/petDepartment"
import { breadcrumbListSchema, faqPageSchema } from "@/lib/seo/schema"
import { getCategorySeo } from "@/lib/strapi"

const STORES: Record<DepartmentPet, { seoHandle: string; path: string; title: string; description: string }> = {
  dogs: {
    seoHandle: "dog",
    path: "/dog",
    title: "Dog Store",
    description:
      "Everything your dog needs: vet-approved food, treats, grooming, toys and health essentials, matched to breed, size and life stage.",
  },
  cats: {
    seoHandle: "cat",
    path: "/cat",
    title: "Cat Store",
    description:
      "Happy cat, healthy life: breed-specific dry food, gravy your cat will finish, litter and hygiene, and hairball care that works.",
  },
}

export async function petDepartmentMetadata(pet: DepartmentPet): Promise<Metadata> {
  const store = STORES[pet]
  const seo = (await getCategorySeo(store.seoHandle))?.seo

  return {
    title: seo?.metaTitle || store.title,
    description: seo?.metaDescription || store.description,
    keywords: seo?.keywords,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: seo?.canonicalUrl || store.path },
    openGraph: seo?.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
  }
}

export default async function PetDepartmentRoute({ pet }: { pet: DepartmentPet }) {
  const store = STORES[pet]
  const categorySeo = await getCategorySeo(store.seoHandle)
  const faqs = categorySeo?.faqs ?? []

  return (
    <div
      className={`${display.variable} ${body.variable}`}
      style={{ fontFamily: "var(--font-body)" }}
    >
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", path: "/" },
            { name: store.title, path: store.path },
          ]),
          ...(faqs.length
            ? [faqPageSchema(faqs.map((f) => ({ question: f.question, answerHtml: f.answer })))]
            : []),
        ]}
      />
      <PetStorePage pet={pet === "dogs" ? "dog" : "cat"} />
    </div>
  )
}
