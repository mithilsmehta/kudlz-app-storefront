"use client"

/**
 * Products matched to the shopper's active pet ("Picked for Choco"), for the Shop by Need page.
 *
 * Renders nothing without a pet profile: PersonalizedRecommendations would otherwise fall back to a generic
 * "Trending Now" row, which is not what a page about needs should open with. The catalogue is loaded here
 * and handed down, because that component ranks products against the pet in the browser.
 */

import { useEffect, useState } from "react"

import { type Product } from "@/lib/api"
import { loadCatalogue } from "@/lib/useCatalogue"
import { useActivePet } from "@/context/ActivePetContext"
import PersonalizedRecommendations from "@/components/recommendations/PersonalizedRecommendations"

export default function NeedPetPicks() {
  const { activePet } = useActivePet()
  const [catalogue, setCatalogue] = useState<Product[]>([])
  const hasPet = Boolean(activePet)

  useEffect(() => {
    if (!hasPet) return
    let live = true
    loadCatalogue().then((next) => {
      if (live) setCatalogue(next)
    })
    return () => {
      live = false
    }
  }, [hasPet])

  if (!hasPet) return null

  return (
    <div className="mt-8">
      <PersonalizedRecommendations products={catalogue} />
    </div>
  )
}
