"use client"

/**
 * Which of the customer's pets the storefront is currently personalizing for.
 *
 * Pet CRUD already existed (lib/api.ts `getPets`, the onboarding flow, the
 * profile page), but nothing tracked a *selected* pet — every pet was equally
 * "the" pet, so no section could say who it was recommending for. This adds
 * that one missing piece and nothing else: it does not create, edit or delete
 * pets, it only remembers a choice among the ones the customer already has.
 *
 * The choice is stored in localStorage rather than on the server. A pet
 * selector is a display preference, not account data — persisting it server-side
 * would mean a write on every toggle and would make two open tabs fight over
 * one value. The stored id is validated against the pets actually returned by
 * the API on every load, so a pet deleted on another device cannot leave the
 * homepage recommending for an animal that no longer exists.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import { Pet, getPets } from "@/lib/api"
import { useAuth } from "@/context/AuthContext"
import type { PetType as PetView } from "@/lib/productFacets"

const STORAGE_KEY = "kudlz_active_pet_id"

/**
 * The Dog / Cat switch (PetThemeSwitch) choice — which species the shop is shown
 * for. Separate from the active pet: a guest has no pets but can still pick,
 * and an owner of a dog can browse as a cat person. Stored as "dogs" | "cats",
 * or "all" once someone has explicitly asked for both; with nothing stored it
 * follows the active pet's species.
 */
const VIEW_KEY = "kudlz_pet_view"
/** The homepage hero's Dog / Cat pick: which species the homepage shows, without touching the vision theme. */
const SPECIES_KEY = "kudlz_home_species"

interface ActivePetContextValue {
  /** Every pet on the account, in the order the API returned them. */
  pets: Pet[]
  /** The pet being personalized for, or null when there are none. */
  activePet: Pet | null
  /** True until the first pet fetch settles — lets callers show a skeleton. */
  isLoading: boolean
  setActivePetId: (petId: string) => void
  /** Re-reads pets from the API, e.g. after the onboarding flow adds one. */
  refreshPets: (options?: { silent?: boolean }) => Promise<void>
  /** Which species the homepage is shown for, or null for both. */
  petView: PetView | null
  /** The vision theme: only an explicit Dog / Cat pick, never inferred from the pet. null = Parent mode. */
  petVision: PetView | null
  /** Sets the vision theme; Dog / Cat also picks that species, null (Parent) keeps the species. */
  setPetView: (view: PetView | null) => void
  /** Picks the homepage species only; the vision theme stays as it is. */
  setPetSpecies: (view: PetView) => void
}

const ActivePetContext = createContext<ActivePetContextValue>({
  pets: [],
  activePet: null,
  isLoading: true,
  setActivePetId: () => {},
  refreshPets: async () => {},
  petView: null,
  petVision: null,
  setPetView: () => {},
  setPetSpecies: () => {},
})

const readStoredId = (key = STORAGE_KEY): string | null => {
  // Guarded because this runs during hydration on the client and because a
  // browser with site data blocked throws on access rather than returning null.
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const writeStoredId = (petId: string | null) => {
  try {
    if (petId) window.localStorage.setItem(STORAGE_KEY, petId)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // A failed persist costs the user their selection on the next visit, which
    // is not worth breaking the page over.
  }
}

export const ActivePetProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isLoading: authLoading } = useAuth()

  const [pets, setPets] = useState<Pet[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [storedView, setStoredView] = useState<string | null>(null)
  const [storedSpecies, setStoredSpecies] = useState<string | null>(null)
  // Until storage is read, petView is a placeholder null; don't let it wipe the
  // data-pet that the layout's inline script already set before paint.
  const [viewRead, setViewRead] = useState(false)

  /*
   * Deliberately NOT read during render: localStorage is unavailable on the
   * server, so seeding useState from it would make the server and client render
   * different markup and trip a hydration mismatch. Reading it in an effect
   * means the first paint matches the server and the stored choice applies a
   * tick later.
   */
  useEffect(() => {
    setActiveId(readStoredId())
    setStoredView(readStoredId(VIEW_KEY))
    setStoredSpecies(readStoredId(SPECIES_KEY))
    setViewRead(true)
  }, [])

  // Keyed on the id: a refreshed customer object is the same person, not a reason to refetch pets (QA BUG-021).
  const userId = user?.id

  /** `silent`: re-read without the loading state, so a page saving a pet keeps its UI mounted. */
  const loadPets = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true
    // getPets() is an authenticated call; without a session it 401s, and the
    // signed-out homepage should show its fallback rather than an error.
    if (!userId) {
      setPets([])
      setIsLoading(false)
      return
    }

    if (!silent) setIsLoading(true)
    try {
      const result = await getPets()
      setPets(result)
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (authLoading) return
    loadPets()
  }, [authLoading, loadPets])

  const setActivePetId = useCallback((petId: string) => {
    setActiveId(petId)
    writeStoredId(petId)
  }, [])

  /*
   * The stored id is a hint, not the truth. If it names a pet that has since
   * been deleted — or one belonging to a previously signed-in account — fall
   * back to the first pet rather than showing an empty personalized section.
   */
  const activePet = useMemo(() => {
    if (pets.length === 0) return null
    return pets.find((p) => p.id === activeId) ?? pets[0]
  }, [pets, activeId])

  // Keep storage in step with the resolved pet, so a stale id is repaired once
  // rather than re-resolved on every render for the rest of the session.
  useEffect(() => {
    if (activePet && activePet.id !== activeId) {
      writeStoredId(activePet.id)
      setActiveId(activePet.id)
    }
  }, [activePet, activeId])

  const setPetSpecies = useCallback((view: PetView) => {
    setStoredSpecies(view)
    try {
      window.localStorage.setItem(SPECIES_KEY, view)
    } catch {
      // Same trade as writeStoredId: the choice lasts this visit only.
    }
  }, [])

  const setPetView = useCallback((view: PetView | null) => {
    const next = view ?? "all"
    setStoredView(next)
    try {
      window.localStorage.setItem(VIEW_KEY, next)
    } catch {
      // Same trade as writeStoredId: the choice lasts this visit only.
    }
    if (view) setPetSpecies(view)
  }, [setPetSpecies])

  // An explicit species pick wins; Parent mode no longer resets it to both.
  const petView: PetView | null =
    storedSpecies === "dogs" || storedSpecies === "cats"
      ? storedSpecies
      : storedView === "dogs" || storedView === "cats"
        ? storedView
        : storedView === "all"
          ? null
          : activePet?.type === "dog"
            ? "dogs"
            : activePet?.type === "cat"
              ? "cats"
              : null

  const petVision: PetView | null = storedView === "dogs" || storedView === "cats" ? storedView : null

  // The site-wide palette (globals.css PET THEME) follows the chosen view.
  useEffect(() => {
    if (!viewRead) return
    if (petVision) document.documentElement.dataset.pet = petVision
    else delete document.documentElement.dataset.pet
  }, [petVision, viewRead])

  const value = useMemo(
    () => ({
      pets,
      activePet,
      isLoading: isLoading || authLoading,
      setActivePetId,
      refreshPets: loadPets,
      petView,
      petVision,
      setPetView,
      setPetSpecies,
    }),
    [pets, activePet, isLoading, authLoading, setActivePetId, loadPets, petView, petVision, setPetView, setPetSpecies]
  )

  return (
    <ActivePetContext.Provider value={value}>
      {children}
    </ActivePetContext.Provider>
  )
}

export const useActivePet = () => useContext(ActivePetContext)
