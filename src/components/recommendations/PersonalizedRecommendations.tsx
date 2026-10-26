"use client"

/**
 * ============================================================
 * KUDLZ — RECOMMENDED FOR <PET>
 * ============================================================
 *
 * Three tiers, in descending order of how much we actually know:
 *
 *   1. An active pet profile  → catalogue ranked against that pet's species,
 *      breed, life stage, allergies and personality (lib/petRecommendations).
 *   2. No pet, but a history  → the behavioural engine's personalized strategy
 *      (lib/recommendations), which learns from what this visitor viewed.
 *   3. Neither                → popular products, plus an "Add your pet" CTA
 *      that explains what the section would become.
 *
 * Tier 3 renders a real product row rather than an empty state on purpose: a
 * signed-out visitor should still get something to shop, and the CTA is an
 * invitation rather than a wall.
 *
 * `products` is passed in from the homepage, which has already loaded the
 * catalogue for its Featured row. Re-fetching here would double every visitor's
 * product request for the same data.
 */

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

import { Product } from "@/lib/api"
import {
  getPersonalizedProducts,
  getPopularProducts,
} from "@/lib/recommendations"
import { recommendForPet, recommendationReason } from "@/lib/petRecommendations"
import { useActivePet } from "@/context/ActivePetContext"
import { ageSummary, petTypeIcon } from "@/lib/pets"

import ProductCard from "@/components/ProductCard"
import { ChevronRight, PawPrint, Plus } from "@/components/icons"

const GRID = "grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5 xl:grid-cols-6"

export default function PersonalizedRecommendations({
  products = [],
}: {
  /** The catalogue, already loaded by the homepage. */
  products?: Product[]
}) {
  /*
   * This component renders on the homepage AND on /profile/pets. On the pets
   * page the cards are directly above it, so a "Manage My Pets" link there
   * would point at the page it is already on.
   */
  const onPetsPage = usePathname() === "/profile/pets"

  const {
    pets,
    activePet,
    setActivePetId,
    isLoading: petsLoading,
  } = useActivePet()

  /** Tier 2/3 results — only fetched when there is no pet to personalise for. */
  const [fallback, setFallback] = useState<Product[] | null>(null)
  const [fallbackTitle, setFallbackTitle] = useState("Trending Now")

  /*
   * Tier 1 is pure computation over props, so it needs no effect and produces
   * no loading state — the moment the catalogue and the pet are both in hand,
   * the row is ready.
   */
  const petPicks = useMemo(
    () => (activePet ? recommendForPet(products, activePet, 6) : []),
    [products, activePet],
  )

  const usePetPicks = Boolean(activePet) && petPicks.length > 0

  useEffect(() => {
    // Skip the network entirely while a pet profile is answering the question.
    if (petsLoading || usePetPicks) return

    let cancelled = false

    const load = async () => {
      const personalized = await getPersonalizedProducts()
      if (cancelled) return

      if (personalized.length > 0) {
        setFallback(personalized)
        setFallbackTitle("Recommended for You")
        return
      }

      const popular = await getPopularProducts()
      if (cancelled) return

      setFallback(popular)
      setFallbackTitle("Trending Now")
    }

    load()

    return () => {
      cancelled = true
    }
  }, [petsLoading, usePetPicks])

  const shown = usePetPicks ? petPicks : (fallback ?? [])
  const isLoading = petsLoading || (!usePetPicks && fallback === null)

  const heading = usePetPicks ? `Picked for ${activePet!.name}` : fallbackTitle

  /*
   * The profile line under the heading — "Based on his profile — Golden
   * Retriever · 3 yrs". It is assembled from fields the pet record actually
   * carries, and each part drops out when unset rather than being guessed at.
   * The design also shows a weight here; we do not store one, so it is omitted
   * rather than invented.
   *
   * `recommendationReason` still supplies the sentence when the pet has neither
   * a breed nor an age on file, so the line is never left dangling after the
   * em dash.
   */
  const profileLine = (() => {
    if (!usePetPicks) {
      return "Thoughtful picks from across the store."
    }

    const pet = activePet!

    const possessive =
      pet.gender === "male" ? "his" : pet.gender === "female" ? "her" : "their"

    const parts = [pet.breed, ageSummary(pet)].filter(Boolean)

    return parts.length > 0
      ? `Based on ${possessive} profile: ${parts.join(" · ")}`
      : recommendationReason(pet)
  })()

  const subtitle = profileLine

  /*
   * Nothing personalised AND nothing popular means the catalogue is empty —
   * the Featured Products section below handles that message, so staying hidden
   * avoids showing the same empty state twice. The pet CTA is the exception: a
   * visitor with no pet is worth prompting even on a thin catalogue.
   */
  if (!isLoading && shown.length === 0 && pets.length > 0) {
    return null
  }

  return (
    /*
     * The whole section sits inside one bordered panel, which is what separates
     * it visually from the category tiles above: this row is about one
     * particular pet, not about the catalogue, and the frame says so.
     */
    <section className="mt-7 rounded-[18px] border border-[var(--kudlz-border)] bg-white p-5 md:mt-10 md:p-7">
      {/* ==================================================
          HEADER
         ================================================== */}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="kudlz-heading text-[20px] md:text-[25px]">
            {heading}
          </h2>

          <p className="mt-1.5 max-w-[540px] text-[12px] leading-5 text-[var(--kudlz-muted)] md:text-[13px]">
            {subtitle}
          </p>
        </div>

        {/* ================================================
            MANAGE MY PETS

            Only offered once there is a pet to manage — with
            none, the add-a-pet CTA at the foot of the section
            is the better door and this would compete with it.
           ================================================ */}

        {pets.length > 0 && !onPetsPage && (
          <Link
            href="/profile/pets"
            className="
              shrink-0 text-[12px] font-semibold text-[var(--kudlz-orange)]
              transition-opacity hover:opacity-75
              md:text-[13px]
            "
          >
            Manage My Pets
          </Link>
        )}
      </div>

      {/* ==================================================
          PET SWITCHER

          Its own row beneath the heading rather than opposite
          it: the "Manage My Pets" link already occupies the
          right-hand side of the header, and a scrolling chip
          rail sharing that row would collide with it at tablet
          width.
         ================================================== */}

      {pets.length > 1 && (
        <div className="mb-5">
          <div
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
            role="group"
            aria-label="Choose which pet to see recommendations for"
          >
            {pets.map((pet) => {
              const Icon = petTypeIcon(pet.type)
              const isActive = pet.id === activePet?.id

              return (
                <button
                  key={pet.id}
                  type="button"
                  onClick={() => setActivePetId(pet.id)}
                  aria-pressed={isActive}
                  className={`
                    flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2
                    text-[12px] font-semibold transition-colors
                    ${
                      isActive
                        ? "border-kudlz-primary bg-kudlz-primary text-white"
                        : "border-[#dbdbe8] bg-white text-[#3c3e81] hover:border-[#bcbcd3]"
                    }
                  `}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {pet.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ==================================================
          PRODUCTS
         ================================================== */}

      {isLoading ? (
        <div className={GRID}>
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="aspect-[1/1.5] animate-pulse rounded-[16px] border border-[#e5e6ee] bg-[#f2f3f8]"
            />
          ))}
        </div>
      ) : (
        <div className={GRID}>
          {shown.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* ==================================================
          ADD-A-PET CTA

          Shown whenever no pet profile is driving the row —
          signed out, or signed in with no pets yet. This is
          the fallback UI: the row above still has products,
          this explains how to make them personal.
         ================================================== */}

      {!petsLoading && !usePetPicks && (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-[18px] border border-dashed border-[#cecedf] bg-[#f2f3f8] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-kudlz-primary text-white">
              <PawPrint className="h-5 w-5" aria-hidden="true" />
            </span>

            <div>
              <p className="font-display text-[16px] font-semibold text-kudlz-primary md:text-[18px]">
                {pets.length === 0
                  ? "Make this list about your pet"
                  : "Choose a pet to personalise this"}
              </p>

              <p className="mt-1 max-w-[460px] text-[12px] leading-5 text-[#616299] md:text-[13px]">
                Tell us your pet&apos;s breed, age and any dietary needs, and
                we&apos;ll match food, treats and toys to them instead of
                showing everyone the same shelf.
              </p>
            </div>
          </div>

          <Link
            href="/onboarding"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-kudlz-primary px-5 py-2.5 text-[12px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-kudlz-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add your pet
          </Link>
        </div>
      )}

      {/* ==================================================
          VIEW ALL FOR THIS PET
         ================================================== */}

      {usePetPicks && (
        <div className="mt-5">
          <Link
            href={`/products?pet=${activePet!.type === "cat" ? "cats" : "dogs"}`}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-kudlz-primary transition-opacity hover:opacity-70"
          >
            Shop everything for {activePet!.name}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  )
}
