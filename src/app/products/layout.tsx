import type { ReactNode } from "react"
import type { Metadata } from "next"

import { getCategorySeo } from "@/lib/strapi"
import { strapiSeoOverrides } from "@/lib/seoMetadata"

// Own title instead of the site default (QA BUG-017). Strapi: Category SEO "products".
export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getCategorySeo("products"))?.seo
  return { title: "All Products", ...strapiSeoOverrides(seo) }
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
