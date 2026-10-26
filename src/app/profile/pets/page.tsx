"use client"
// h1-check: expected 2 (the account overview heading and the section heading are
// separate branches of the profile page and never render together)

/**
 * ============================================================
 * MY PETS
 * ============================================================
 *
 * The pet cards and, beneath them, the products matched to whichever pet is
 * active — the two halves of the same idea, which is why they are on one page
 * rather than two. A shopper who has just corrected Bruno's breed or age sees
 * what that changed without navigating anywhere.
 *
 * MOVED OFF /profile, where both used to render inline. The recommendation row
 * needs the product catalogue, and loading the catalogue to show somebody their
 * account overview was the single slowest thing on that page. Here it is loaded
 * by the page that actually uses it.
 *
 * THE CATALOGUE IS FETCHED HERE AND HANDED DOWN rather than fetched inside
 * PersonalizedRecommendations, because that component ranks products against
 * the active pet profile in the browser and takes the list as a prop — given
 * none it quietly falls back to a generic "Trending Now" row, which is not what
 * belongs under somebody's pet cards.
 */

import { useEffect, useState } from "react"

import { type Product } from "@/lib/api"
import { loadCatalogue } from "@/lib/useCatalogue"
import { useRequireAuth } from "@/lib/useRequireAuth"

import ProfilePage from "@/components/profile-design/Profile"
import Spinner from "@/components/Spinner"
import MyPets from "@/components/onboarding/MyPets"
import PersonalizedRecommendations from "@/components/recommendations/PersonalizedRecommendations"

export default function MyPetsPage() {
  const { isReady } = useRequireAuth()
  const [catalogue, setCatalogue] = useState<Product[]>([])

  useEffect(() => {
    let live = true

    loadCatalogue().then((next) => {
      if (live) setCatalogue(next)
    })

    return () => {
      live = false
    }
  }, [])

  // Same frame as the other account sections (sidebar, heading); the pet manager inside is unchanged.
  return (
    <ProfilePage accountSection={{
      title: "My pets",
      description: "Their passports, wellness and the details that shape what we show them.",
      content: isReady ? <>
        {/*
          `signedIn` is always true here — useRequireAuth sends anybody else to
          sign in — but the prop stays so MyPets keeps working wherever else it is used.
        */}
        <MyPets signedIn />

        {/*
          The catalogue arrives a moment after the pets do. PersonalizedRecommendations
          renders its own skeleton row in the meantime, so the section does not
          pop in and shove the cards up the page.
        */}
        <div className="mt-2">
          <PersonalizedRecommendations products={catalogue} />
        </div>
      </> : <div className="pf-section-loading"><Spinner label="Loading your pets" /></div>,
    }} />
  )
}
