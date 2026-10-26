import type { Metadata } from "next"

import { getNutritionPage } from "@/lib/strapi"
import { pageMetadata } from "@/lib/seoMetadata"

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getNutritionPage())?.seo
  return pageMetadata(seo, {
    title: "Nutrition and Supplements",
    description:
      "Nutrition and supplement picks for dogs and cats, with guidance on what to look for. Check with your vet about your own pet's needs.",
    path: "/nutrition-supplements",
  })
}

export default function NutritionLayout({ children }: { children: React.ReactNode }) {
  return children
}
