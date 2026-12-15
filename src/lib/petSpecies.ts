"use client"

import { useMemo } from "react"
import type { Product } from "@/lib/api"
import { useActivePet } from "@/context/ActivePetContext"
import { getPetTypes, type PetType } from "@/lib/productFacets"

/**
 * The one species a signed-in customer's saved pets all share ("dogs" / "cats"), or null when they have both,
 * no dog or cat, or no pets yet (in which case everything shows as before). Birds, reptiles etc. are ignored.
 */
export function usePetSpecies(): PetType | null {
  const { pets } = useActivePet()
  return useMemo(() => {
    const dogs = pets.some((pet) => pet.type === "dog")
    const cats = pets.some((pet) => pet.type === "cat")
    return dogs && !cats ? "dogs" : cats && !dogs ? "cats" : null
  }, [pets])
}

/** Drops products made only for the other species. Untagged and both-species products stay. */
export function filterForSpecies(products: Product[], only: PetType | null): Product[] {
  if (!only) return products
  return products.filter((product) => {
    const types = getPetTypes(product)
    return types.length === 0 || types.includes(only)
  })
}
