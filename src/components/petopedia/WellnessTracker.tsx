"use client"

/**
 * ============================================================
 * KUDLZ & CARE — WELLNESS / MY PET
 * ============================================================
 *
 * Three states, from the same ActivePetContext the homepage and My Pets use:
 *
 *   - Signed in with pets → the customer's own pet as a "Pet Wellness Book".
 *     Closed, its cover sits beside the copy with the pet's details and next
 *     dose; opened, it unfolds in the same spot: page 1 is its ID and care
 *     links, page 2 its vaccination and deworming record. Bookmark tabs
 *     switch pets when there is more than one.
 *   - Signed out, or signed in with no pets → an EXAMPLE preview (Bruno),
 *     labelled as such, and "Create My Pet Profile".
 *   - Still loading a signed-in customer's pets → a skeleton, so the example
 *     does not flash up before their own pet replaces it.
 *
 * A real pet's reminders come only from doses its owner recorded (see
 * PetVaccinations): the breed and the vaccination log are saved on the pet, the
 * same record My Pets edits, and next-due dates are suggestions worked out from
 * those doses. Nothing is ever shown as due for a vaccine nobody entered.
 */

import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { useState, type ReactNode } from "react"

import { ArrowRight, CalendarDays, Check, PawPrint, Shield } from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import { useActivePet } from "@/context/ActivePetContext"
import type { Pet } from "@/lib/api"
import { careHref, GUIDES_ANCHOR, type CareSpecies } from "@/lib/kudlzCare"
import { LIFE_STAGE_GROUPS, type LifeStageGroup } from "@/lib/kudlzCareContent"
import { ageSummary, petTypeLabel, sizeLabel } from "@/lib/pets"
import { formatVaccineDate, petWellness, vaccineProgress, type VaccineStatus } from "@/lib/vaccinations"
import CareImage from "./CareImage"
import PetVaccinations from "./PetVaccinations"

const STATUS: Record<VaccineStatus, { label: string; className: string; dot: string }> = {
  overdue: { label: "Due", className: "bg-[#f2f3f8] text-[#5d5f96]", dot: "bg-[#ff7b00]" },
  "due-soon": { label: "Due", className: "bg-[#f2f3f8] text-[#5d5f96]", dot: "bg-[#ff7b00]" },
  "up-to-date": { label: "Up to date", className: "bg-[#f2f3f8] text-[#393a7f]", dot: "bg-[#545691]" },
  upcoming: { label: "Upcoming", className: "bg-[#f2f3f8] text-[#51528e]", dot: "bg-[#acadc9]" },
}

const WHITE_BUTTON =
  "inline-flex h-[52px] items-center justify-center rounded-full bg-white px-8 text-[15px] font-semibold text-kudlz-primary transition-[background-color,transform] hover:bg-[#f2f3f8] motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-primary"
const GHOST_BUTTON =
  "inline-flex h-[52px] items-center justify-center rounded-full border border-white/30 px-8 text-[15px] font-semibold !text-white transition-colors hover:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-primary"

const FALLBACK_AVATAR: Record<CareSpecies, string> = {
  dog: "/images/breeds/golden-retriever.webp",
  cat: "/images/breeds/maine-coon.webp",
}

const careSpecies = (pet: Pet): CareSpecies | undefined =>
  pet.type === "dog" || pet.type === "cat" ? pet.type : undefined

/**
 * Which of the page's three stages a pet belongs to, from whichever age field
 * the owner filled in. Only picks a guide section to link — never shown as a
 * statement about the pet.
 */
function stageOf(pet: Pet): LifeStageGroup | undefined {
  if (pet.life_stage === "baby") return "young"
  if (pet.life_stage === "senior") return "senior"
  if (pet.life_stage === "young" || pet.life_stage === "adult") return "adult"

  if (pet.approx_age === "under_six_months" || pet.approx_age === "six_to_twelve_months") return "young"
  if (pet.approx_age === "over_seven_years") return "senior"
  if (pet.approx_age) return "adult"

  if (pet.birthday) {
    const born = new Date(pet.birthday)
    if (!Number.isNaN(born.getTime())) {
      const years = (Date.now() - born.getTime()) / (365.25 * 24 * 3600 * 1000)
      if (years < 1) return "young"
      if (years >= 7) return "senior"
      return "adult"
    }
  }
  return undefined
}

export default function WellnessTracker({ embedded = false }: { embedded?: boolean } = {}) {
  const { user, isLoading: authLoading } = useAuth()
  const { pets, activePet, isLoading: petsLoading, setActivePetId, refreshPets } = useActivePet()

  const loading = authLoading || (Boolean(user) && petsLoading)
  const own = !loading && activePet ? activePet : null

  // The book opens where its cover sat: copy stays on the left, and the open spread takes a wider right column.
  const [open, setOpen] = useState(false)
  const reduceMotion = useReducedMotion()

  // The copy keeps one size whether the book is open or closed, so opening it never resizes the text.
  const ease = ""
  const headingSize = "md:text-[44px]"
  const leadSize = ""
  const noteSize = ""

  const tabs = own && pets.length > 1 ? <PetTabs pets={pets} activeId={own.id} onSelect={setActivePetId} /> : undefined
  const close = () => setOpen(false)

  const panel = (
        // overflow-clip, not -hidden: a clip box can't be scrolled by script, so focus or scrolling never shifts its content.
        <div data-wellness-panel className="relative isolate overflow-clip rounded-[36px] bg-kudlz-primary px-5 py-12 sm:px-10 md:px-14 md:py-16 lg:px-16">
          <div aria-hidden="true" className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#545691] opacity-30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-32 right-0 -z-10 h-96 w-96 rounded-full bg-[#b1b2cd] opacity-20 blur-3xl" />

          <div
            // One grid open or closed, so the copy never reflows when the book opens.
            className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] lg:gap-10"
          >
            <div className={`min-w-0 ${open ? "" : "lg:self-center"}`}>
              <p className="mb-4 inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-[#b1b2cd]">
                <Shield className="h-4 w-4" aria-hidden="true" />
                {own ? "Pet Wellness Book" : "Wellness reminders"}
              </p>
              <h2 id="wellness-title" className={`kudlz-heading text-[30px] leading-[1.08] !text-white ${headingSize} ${ease}`}>
                {own ? `Keep ${own.name}'s wellness on track` : "Keep your pet's wellness on track"}
              </h2>

              {own ? (
                <>
                  <p className={`mt-4 max-w-[480px] text-[16px] leading-7 text-white/80 md:text-[17px] md:leading-8 ${leadSize} ${ease}`}>
                    Record {own.name}&apos;s vaccinations and deworming, and see when the next dose is due.
                  </p>
                  <p className={`mt-4 max-w-[480px] text-[13.5px] leading-6 text-white/60 ${noteSize} ${ease}`}>
                    Saved to {own.name}&apos;s profile in My Pets. Suggested dates follow a common schedule — your
                    vet&apos;s advice comes first.
                  </p>
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Link href="/profile/pets" className={WHITE_BUTTON}>
                      Manage My Pets
                    </Link>
                    <Link href="/onboarding" className={GHOST_BUTTON}>
                      Add another pet
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className={`mt-4 max-w-[480px] text-[16px] leading-7 text-white/80 md:text-[17px] md:leading-8 ${leadSize} ${ease}`}>
                    Keep vaccinations, deworming and routine wellness reminders organised in one place.
                  </p>
                  <p className={`mt-4 max-w-[480px] text-[13.5px] leading-6 text-white/60 ${noteSize} ${ease}`}>
                    Create a pet profile and add the doses they&apos;ve had. Their Wellness Book then suggests when the
                    next one is due.
                  </p>
                  {!loading && (
                    <Link href="/onboarding" className={`mt-8 ${WHITE_BUTTON}`}>
                      Create My Pet Profile
                    </Link>
                  )}
                </>
              )}
            </div>

            {loading ? (
              <SkeletonCover />
            ) : open ? (
              // Unfolds from the spine, where the cover's swing left off.
              <motion.div
                className="min-w-0"
                initial={reduceMotion ? false : { opacity: 0, scaleX: 0.5 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: "center" }}
              >
                {own ? (
                  <OwnPetBook pet={own} tabs={tabs} onClose={close} onSaved={() => void refreshPets({ silent: true })} />
                ) : (
                  <ExampleBook onClose={close} />
                )}
              </motion.div>
            ) : own ? (
              <OwnPetCover
                pet={own}
                tabs={tabs}
                onOpen={() => setOpen(true)}
              />
            ) : (
              <ExampleCover onOpen={() => setOpen(true)} />
            )}
          </div>
        </div>
  )

  // Embedded in a page that already has its own section and gutters (Kudlz & Care), only the panel renders.
  if (embedded) return panel
  return (
    <section aria-labelledby="wellness-title" className="py-16 md:py-24">
      <div className="kudlz-container">{panel}</div>
    </section>
  )
}

/** Bookmark tabs on the book's top edge, one per pet. */
function PetTabs({ pets, activeId, onSelect }: { pets: Pet[]; activeId: string; onSelect: (id: string) => void }) {
  return (
    <div className="relative z-10 -mb-px flex min-w-0 gap-1.5 overflow-x-auto px-6 sm:px-9" role="group" aria-label="Choose a pet">
      {pets.map((p) => {
        const active = p.id === activeId
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p.id)}
            aria-pressed={active}
            className={`shrink-0 rounded-t-[14px] px-4 pb-2 pt-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              active ? "bg-[#f2f3f8] text-kudlz-primary" : "bg-white/10 text-white/80 hover:bg-white/20"
            }`}
          >
            {p.name}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The closed book: a modern hardcover notebook. Cream cover with a soft spine
 * crease, an elastic strap and the page block just showing. It lifts on hover
 * (no 3D tilt at rest: a tilted cover grows past its box and gets clipped). A
 * click swings the cover open on the spine, then `onOpen` swaps in the full
 * spread. From `xl` it sits exactly where the spread's right page will be
 * (spine on the centre line, same header row for the tabs), so opening it
 * swings the cover over to become the left page instead of jumping.
 */
function BookCover({
  name,
  avatar,
  details,
  notes,
  badge,
  tabs,
  onOpen,
}: {
  name: string
  avatar: string
  details: string[]
  notes: string[]
  badge?: string
  tabs?: ReactNode
  onOpen: () => void
}) {
  const [opening, setOpening] = useState(false)
  const open = () => {
    if (opening) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onOpen()
    setOpening(true)
    window.setTimeout(onOpen, 450)
  }

  return (
    <div className="mx-auto w-full max-w-[1080px]">
      <div className="mx-auto w-full max-w-[340px] xl:ml-[50%] xl:w-1/2 xl:max-w-none">
      {/* Same height as the open book's tabs + Close row, so the tops line up. */}
      <div className="flex min-h-[50px] items-end">{tabs}</div>
      <button
        type="button"
        onClick={open}
        aria-label={`Open ${name}'s wellness book`}
        className="group relative block w-full text-left [perspective:2000px] focus-visible:outline-none"
      >
        {/* Page block, a hair past the cover's right and bottom edges. */}
        <span aria-hidden="true" className="absolute -right-2 bottom-[-5px] left-3 top-2 rounded-r-[24px] rounded-bl-[8px] bg-[#d9dae7]" />
        <span aria-hidden="true" className="absolute -right-1 bottom-[-2px] left-2 top-1 rounded-r-[24px] rounded-bl-[8px] bg-white" />

        <span
          className={`relative flex min-h-[460px] flex-col overflow-hidden rounded-[6px_24px_24px_6px] bg-[#f2f3f8] xl:aspect-[3/4] py-6 pl-9 pr-12 shadow-[0_28px_56px_-24px_rgba(0,0,0,0.65)] [transform-origin:left_center] motion-safe:transition-[transform,box-shadow] motion-safe:duration-[450ms] group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-kudlz-primary ${
            opening
              ? "[transform:rotateY(-95deg)]"
              : "motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:shadow-[0_36px_64px_-24px_rgba(0,0,0,0.7)]"
          }`}
        >
          {/* Spine: a soft crease, not a seam. */}
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#d4d4e3] to-[#f2f3f8]" />
          <span aria-hidden="true" className="absolute inset-y-0 left-4 w-px bg-[#d0d0e0]" />
          {/* Elastic strap, notebook style. */}
          <span aria-hidden="true" className="absolute inset-y-0 right-5 w-2.5 bg-[var(--kudlz-orange,#ff7b00)] shadow-[inset_-2px_0_0_rgba(0,0,0,0.12)]" />

          <span className="relative flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#8a8bb4]">Wellness Book</span>
            <PawPrint className="h-4 w-4 text-[#b5b5cf]" aria-hidden="true" />
          </span>

          <span className="relative mt-4 block aspect-[5/4] w-full overflow-hidden rounded-[18px] bg-[#e6e6ef]">
            <CareImage src={avatar} alt="" fill sizes="280px" className="object-cover object-top" />
            {badge && (
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-kudlz-primary">
                {badge}
              </span>
            )}
          </span>

          <span className="kudlz-heading relative mt-5 block truncate text-[30px] leading-none">{name}</span>
          {details.length > 0 && (
            <span className="relative mt-2 block truncate text-[13px] text-[#7e7fab]">{details.join(" · ")}</span>
          )}

          <span className="relative mt-auto block space-y-1.5 pt-5">
            {notes.map((note) => (
              <span key={note} className="flex items-center gap-2 text-[12.5px] text-[#4f518d]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--kudlz-orange,#ff7b00)]" aria-hidden="true" />
                <span className="truncate">{note}</span>
              </span>
            ))}
          </span>

          <span className="relative mt-5 flex items-center justify-between border-t border-[#e0e0eb] pt-4">
            <span className="text-[13px] font-semibold text-kudlz-primary">Open the book</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-kudlz-primary text-white transition-transform motion-safe:group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
        </span>
      </button>
      </div>
    </div>
  )
}

function OwnPetCover({ pet, tabs, onOpen }: { pet: Pet; tabs?: ReactNode; onOpen: () => void }) {
  const species = careSpecies(pet)
  const progress = vaccineProgress(pet.vaccinations ?? [], species ?? "dog")
  const due = progress
    .filter((p) => p.next)
    .sort((a, b) => a.next!.date.localeCompare(b.next!.date))[0]
  const notes = progress.length
    ? [
        `${progress.length} ${progress.length === 1 ? "vaccine" : "vaccines"} recorded`,
        ...(due ? [`Next: ${due.name} around ${formatVaccineDate(due.next!.date)}`] : []),
      ]
    : ["No vaccinations recorded yet"]

  return (
    <BookCover
      name={pet.name}
      avatar={pet.avatar_url || (species ? FALLBACK_AVATAR[species] : "/images/hero/dog-cat.webp")}
      details={[pet.breed || petTypeLabel(pet.type), ageSummary(pet)].filter(Boolean) as string[]}
      notes={notes}
      tabs={tabs}
      onOpen={onOpen}
    />
  )
}

function ExampleCover({ onOpen }: { onOpen: () => void }) {
  const pet = petWellness[0]
  return (
    <BookCover
      name={pet.petName}
      avatar={FALLBACK_AVATAR.dog}
      details={[pet.breed, pet.age]}
      notes={[`${pet.vaccines.length} vaccines in this example`]}
      badge="Example"
      onOpen={onOpen}
    />
  )
}

function SkeletonCover() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your pet"
      className="mx-auto mt-[50px] flex min-h-[460px] w-full max-w-[340px] flex-col rounded-[6px_24px_24px_6px] bg-[#f2f3f8]/90 py-6 pl-9 pr-12 xl:ml-[50%] xl:aspect-[3/4] xl:w-1/2 xl:max-w-none"
    >
      <span className="block h-3 w-28 animate-pulse rounded bg-[#e5e5ee]" />
      <span className="mt-4 block aspect-[5/4] w-full animate-pulse rounded-[18px] bg-[#e5e5ee]" />
      <span className="mt-5 block h-7 w-32 animate-pulse rounded bg-[#e5e5ee]" />
      <span className="mt-2 block h-3 w-44 animate-pulse rounded bg-[#f2f3f8]" />
    </div>
  )
}

/**
 * An open book: two facing pages from `xl` (it shares the band with the copy), with a shaded spine and page edges
 * showing underneath; one page under the other on smaller screens. `tabs` sit
 * on the top edge like bookmarks, beside the button that closes it again.
 */
function Book({
  label,
  tabs,
  left,
  right,
  onClose,
}: {
  label: string
  tabs?: ReactNode
  left: ReactNode
  right: ReactNode
  onClose: () => void
}) {
  return (
    <div className="mx-auto max-w-[1080px]">
      <div className="flex min-h-[50px] items-end justify-between gap-3">
        <div className="min-w-0">{tabs}</div>
        <button
          type="button"
          onClick={onClose}
          className="mb-3 shrink-0 rounded-full border border-white/30 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Close book
        </button>
      </div>
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-x-4 -bottom-4 top-4 rounded-[22px] bg-[#bbbcd3]" />
        <div aria-hidden="true" className="absolute inset-x-2 -bottom-2 top-2 rounded-[22px] bg-[#dcdde9]" />
        <article
          aria-label={label}
          className="relative grid overflow-hidden rounded-[22px] bg-[#f2f3f8] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.55)] xl:grid-cols-2"
        >
          <div className="min-w-0 p-6 sm:p-8 xl:pr-10">{left}</div>
          <div className="min-w-0 border-t border-dashed border-[#d5d6e4] p-6 sm:p-8 xl:border-l xl:border-t-0 xl:border-solid xl:pl-10">
            {right}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-20 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(0,2,90,0.06)_40%,rgba(0,2,90,0.15)_50%,rgba(0,2,90,0.06)_60%,transparent)] xl:block"
          />
        </article>
      </div>
    </div>
  )
}

function PageHead({ title, page }: { title: string; page?: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#e2e3ec] pb-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7e7fab]">{title}</p>
      {page && <span className="text-[12px] italic text-[#a4a5c4]">p. {page}</span>}
    </div>
  )
}

/** The ID page's facts, as a ruled ledger. Empty answers are left out. */
function Ledger({ facts }: { facts: [string, string | null | undefined][] }) {
  return (
    <dl className="mt-6 divide-y divide-dashed divide-[#d5d6e4] text-[14px]">
      {facts
        .filter(([, value]) => value)
        .map(([key, value]) => (
          <div key={key} className="flex justify-between gap-4 py-2.5">
            <dt className="text-[#7e7fab]">{key}</dt>
            <dd className="text-right font-medium text-kudlz-primary">{value}</dd>
          </div>
        ))}
    </dl>
  )
}

function OwnPetBook({
  pet,
  tabs,
  onClose,
  onSaved,
}: {
  pet: Pet
  tabs?: ReactNode
  onClose: () => void
  onSaved: () => void
}) {
  const species = careSpecies(pet)
  const stage = stageOf(pet)
  const stageDef = LIFE_STAGE_GROUPS.find((s) => s.id === stage)
  const stageLabel = stageDef ? stageDef.label[species ?? "both"] : undefined
  const avatar = pet.avatar_url || (species ? FALLBACK_AVATAR[species] : "/images/hero/dog-cat.webp")

  // Care links scoped to this pet, each landing on guides that exist ("nutrition"
  // and "buying" match the Dog/Cat Nutrition and Buying Guides topics). Species-only
  // links for a bird or reptile would point at dog/cat guidance, so those get the
  // unfiltered list instead.
  const links = [
    species && {
      label: `Nutrition for ${pet.name}`,
      hint: "What to feed, portions and food changes",
      href: careHref({ species, category: "nutrition" }, GUIDES_ANCHOR),
    },
    species && {
      label: `Buying food for ${pet.name}`,
      hint: "Labels, genuine products and sellers",
      href: careHref({ species, category: "buying" }, GUIDES_ANCHOR),
    },
    {
      label: species ? `All ${species} guides` : "Browse care guides",
      hint: "Everything on Kudlz & Care",
      href: species ? careHref({ species }, GUIDES_ANCHOR) : `#${GUIDES_ANCHOR}`,
    },
  ].filter(Boolean) as { label: string; hint: string; href: string }[]

  return (
    <Book
      label={`${pet.name}'s wellness book`}
      tabs={tabs}
      onClose={onClose}
      left={
        <>
          <PageHead title="Pet Wellness Book" page={1} />
          <div className="mt-6 flex items-center gap-5">
            <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-[#f2f3f8] ring-4 ring-[#f2f3f8]">
              <CareImage src={avatar} alt="" fill sizes="96px" className="object-cover object-top" />
            </span>
            <div className="min-w-0">
              <p className="kudlz-heading truncate text-[28px] leading-tight">{pet.name}</p>
              {stageLabel && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f2f3f8] px-3 py-1 text-[12px] font-semibold text-[#393a7f]">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  {stageLabel} stage
                </span>
              )}
            </div>
          </div>

          <Ledger
            facts={[
              ["Species", petTypeLabel(pet.type)],
              ["Breed", pet.breed],
              ["Age", ageSummary(pet)],
              ["Size", sizeLabel(pet.size)],
              ["Spayed / neutered", pet.spayed_neutered == null ? null : pet.spayed_neutered ? "Yes" : "No"],
            ]}
          />

          <p className="mt-8 text-[12px] font-bold uppercase tracking-[0.14em] text-[#7e7fab]">
            Recommended for {pet.name}
          </p>
          <ul className="mt-3 space-y-2.5">
            {links.map((l) => (
              <li key={l.label}>
                <Link
                  href={l.href}
                  className="group flex items-center justify-between gap-3 rounded-[16px] bg-[#f2f3f8] px-4 py-3.5 transition-colors hover:bg-[#e6e7ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14.5px] font-semibold text-kudlz-primary">{l.label}</span>
                    <span className="block truncate text-[12.5px] text-[#7e7fab]">{l.hint}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-kudlz-primary transition-transform motion-safe:group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      }
      right={
        <>
          <PageHead title="Vaccination & deworming record" />
          <PetVaccinations key={pet.id} pet={pet} onSaved={onSaved} showBreed={false} perPage={2} />
        </>
      }
    />
  )
}

function ExampleBook({ onClose }: { onClose: () => void }) {
  const pet = petWellness[0]
  const summary = (["Due", "Up to date", "Upcoming"] as const)
    .map((label) => ({ label, n: pet.vaccines.filter((v) => STATUS[v.status].label === label).length }))
    .filter((s) => s.n > 0)

  return (
    <Book
      label="Example wellness book"
      onClose={onClose}
      left={
        <>
          <PageHead title="Pet Wellness Book" page={1} />
          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-5">
              <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full ring-4 ring-[#f2f3f8]">
                <CareImage src={FALLBACK_AVATAR.dog} alt="" fill sizes="96px" className="object-cover object-top" />
              </span>
              <p className="kudlz-heading truncate text-[28px] leading-tight">{pet.petName}</p>
            </div>
            <span className="shrink-0 rounded-full border border-[#d8d8e6] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#7e7fab]">
              Example
            </span>
          </div>
          <Ledger
            facts={[
              ["Breed", pet.breed],
              ["Age", pet.age],
            ]}
          />
        </>
      }
      right={
        <figure>
          <PageHead title="Vaccination & deworming record" />
          <div className="mt-6 flex flex-wrap gap-2">
            {summary.map((s) => (
              <span key={s.label} className="rounded-full bg-[#f2f3f8] px-3 py-1 text-[12px] font-medium text-[#4f518d]">
                {s.n} {s.label.toLowerCase()}
              </span>
            ))}
          </div>

          <ul className="mt-5 space-y-2.5">
            {pet.vaccines.map((v) => {
              const status = STATUS[v.status]
              return (
                <li key={v.name} className="flex items-center justify-between gap-3 rounded-[16px] bg-[#f2f3f8] px-4 py-3.5">
                  <span className="flex min-w-0 items-center gap-3">
                    <CalendarDays className="h-4 w-4 shrink-0 text-[#9596bb]" aria-hidden="true" />
                    <span className="truncate text-[14.5px] font-medium text-kudlz-primary">{v.name}</span>
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${status.className}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                    {status.label}
                  </span>
                </li>
              )
            })}
          </ul>

          <figcaption className="mt-4 text-[12px] leading-5 text-[#7e7fab]">
            Illustrative preview with an example pet. Reminders are not medical advice — always follow your vet&apos;s
            schedule.
          </figcaption>
        </figure>
      }
    />
  )
}
