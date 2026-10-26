import type { Metadata } from "next"

import { getContactSeo } from "@/lib/strapi"
import { pageMetadata } from "@/lib/seoMetadata"

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getContactSeo()
  return pageMetadata(seo, {
    title: "Contact Us",
    description:
      "Questions about an order, delivery, a return or a product? Contact the Kudlz team by message, email or WhatsApp.",
    path: "/contact",
  })
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}
