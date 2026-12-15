import type { ReactNode } from "react"
import type { Metadata } from "next"

import { getCategorySeo } from "@/lib/strapi"
import { strapiSeoOverrides } from "@/lib/seoMetadata"

// Own title instead of the site default (QA BUG-017). Strapi: Category SEO "support".
export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getCategorySeo("support"))?.seo
  return { title: "Help & Support", ...strapiSeoOverrides(seo) }
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
