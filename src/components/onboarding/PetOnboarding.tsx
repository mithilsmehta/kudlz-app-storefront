"use client"

/**
 * Multi-step pet onboarding.
 *
 * Holds all five steps' state in one `PetForm` object and saves once, on
 * Finish — not per step. Saving incrementally would leave half-built pet rows
 * behind every time someone abandoned the flow, and there is no partial pet
 * worth keeping.
 *
 * Validation lives in petForm.ts's `stepIsValid`, which is what disables Next.
 * The pattern to notice: Next is disabled but the fields are never
 * error-highlighted while untouched — nagging someone about a field they have
 * not reached yet is the fastest way to make a form feel hostile. Instead the
 * footer names what is still missing, so a disabled button is never a puzzle.
 *
 * Visually this is a KUDLZ card: 20px radius, beige hairline, cream-to-white
 * header, maroon primary — the same anatomy as the brand and category cards,
 * so the form belongs to the storefront it interrupts.
 */

import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useState } from "react"
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Loader2,
  PawPrint,
  Plus,
  Sparkles,
} from "@/components/icons"
import { createPet, Pet, updatePet } from "@/lib/api"
import ErrorBanner from "@/components/ErrorBanner"
import StepBasicInfo from "./StepBasicInfo"
import StepBreedAge from "./StepBreedAge"
import StepCoat from "./StepCoat"
import StepDietLifestyle from "./StepDietLifestyle"
import StepHealth from "./StepHealth"
import {
  emptyPetForm,
  formDoses,
  formToDraft,
  PetForm,
  stepIsValid,
} from "./petForm"

const STEPS = [
  { title: "Basic Info", short: "Basics" },
  { title: "Breed & Age", short: "Breed" },
  { title: "Coat", short: "Coat" },
  { title: "Diet & Lifestyle", short: "Lifestyle" },
  { title: "Health & Vaccines", short: "Health" },
] as const

/**
 * Slide direction is driven by which way the customer moved, so going back
 * animates backwards. A single fixed direction reads as a glitch on Back.
 */
const slide = {
  enter: (dir: number) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -40 : 40, opacity: 0 }),
}

/**
 * What the current step is still waiting on, phrased as a nudge rather than an
 * error. Mirrors `stepIsValid`: if that says a step is incomplete, this says
 * why, so a dimmed Continue is never a puzzle.
 */
function missingHint(step: number, form: PetForm): string | null {
  if (step === 0) {
    const missing = [
      !form.type && "pet type",
      !form.name.trim() && "name",
      !form.gender && "gender",
    ].filter(Boolean) as string[]
    return missing.length ? `Add their ${missing.join(", ")} to continue.` : null
  }
  if (step === 1) {
    if (!form.breed.trim()) return "Pick a breed to continue."
    if (form.ageMode === "exact" && !form.birthday) return "Add their date to continue."
    if (form.ageMode === "stage" && !form.lifeStage) return "Pick a life stage to continue."
    if (form.ageMode === "unknown" && !form.approxAge)
      return "Pick an age range to continue."
  }
  if (step === 4) {
    const { error } = formDoses(form)
    return error ? error[0].toUpperCase() + error.slice(1) : null
  }
  return null
}

export interface PetOnboardingProps {
  /** Called after each successful save, with the created pet. */
  onPetSaved?: (pet: Pet) => void
  /** "Skip for now" and the final "Start Exploring" both land here. */
  onDone?: () => void
  /** Label for the final CTA — "Go to Dashboard" in an app shell. */
  doneLabel?: string
  /** Every form change, for live previews such as the pet passport. */
  onChange?: (form: PetForm) => void
}

export default function PetOnboarding({
  onPetSaved,
  onDone,
  doneLabel = "Start Exploring",
  onChange,
}: PetOnboardingProps) {
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [form, setForm] = useState<PetForm>(emptyPetForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedPets, setSavedPets] = useState<Pet[]>([])
  const [complete, setComplete] = useState(false)
  // Once the passport has been generated the pet exists; later saves from the edit flow update it instead of adding a duplicate.
  const [savedId, setSavedId] = useState<string | null>(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onChange?.(form), [form])

  const patch = (changes: Partial<PetForm>) =>
    setForm((prev) => ({ ...prev, ...changes }))

  const go = (next: number) => {
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  const canAdvance = stepIsValid(step, form)
  const hint = canAdvance ? null : missingHint(step, form)

  /** "Generate pet passport" on the last step, once every step has been through. */
  const finish = async () => {
    setSaving(true)
    setError(null)
    try {
      const { doses } = formDoses(form)
      const sendDoses = doses.length ? doses : null
      const pet = savedId
        ? await updatePet(savedId, formToDraft(form))
        : await createPet({ ...formToDraft(form), vaccinations: sendDoses })
      setSavedId(pet.id)
      setSavedPets((prev) => (savedId ? prev.map((p) => (p.id === pet.id ? pet : p)) : [...prev, pet]))
      onPetSaved?.(pet)
      setComplete(true)
    } catch (e: any) {
      setError(e?.message || "Could not save your pet. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const addAnother = () => {
    setForm(emptyPetForm())
    setDirection(1)
    setStep(0)
    setComplete(false)
    setSavedId(null)
    setError(null)
  }

  /** Back to the form with every answer kept, to change details on the issued passport. */
  const editDetails = () => {
    setDirection(-1)
    setStep(0)
    setComplete(false)
    setError(null)
  }

  // ─── Success ──────────────────────────────────────────────────────────────
  if (complete) {
    const latest = savedPets[savedPets.length - 1]
    const shownImage = latest?.avatar_url

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="
          overflow-hidden rounded-[24px] border border-[#f2f3f8] bg-white text-center
          shadow-[0_18px_36px_-16px_rgba(24,26,105,0.22)]
        "
      >
        <div className="bg-kudlz-bg px-6 pb-9 pt-10 sm:px-10">
          <motion.div
            initial={{ scale: 0, rotate: -25 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
            className="
              mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full
              border-4 border-white bg-kudlz-surface
              shadow-[0_14px_30px_-18px_rgba(24,26,105,0.45)]
            "
          >
            {shownImage ? (
              /* Same reasoning as the uploader: the avatar host varies by
                 environment, so next/image would need per-environment config. */
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownImage} alt="" className="h-full w-full object-cover" />
            ) : (
              <PawPrint className="h-10 w-10 text-kudlz-primary" aria-hidden="true" />
            )}
          </motion.div>

          <h2 className="kudlz-heading mt-5 text-[25px] leading-tight sm:text-[29px]">
            Your pet passport is ready
          </h2>
          <p className="mt-2 text-[16px] font-bold text-kudlz-coral-ink" role="status">
            Here is {latest?.name ? `${latest.name}’s` : "your pet’s"} passport.
          </p>
          <p className="mx-auto mt-2.5 max-w-[46ch] text-[15.5px] leading-relaxed text-[#5e5f97]">
            We&apos;ll use {latest?.name}&apos;s profile to suggest the right food, treats
            and care. You can edit it any time from your profile.
          </p>

          {savedPets.length > 1 && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-semibold text-kudlz-primary">
              <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
              {savedPets.length} pets added
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[#f2f3f8] p-5 sm:flex-row sm:justify-center sm:p-6">
          <button
            type="button"
            onClick={addAnother}
            className="
              inline-flex h-12 items-center justify-center gap-2 rounded-full border
              border-[#4a4b8a] bg-white px-6 text-[15px] font-semibold text-kudlz-primary
              transition-colors hover:border-kudlz-primary hover:bg-[#f2f3f8]
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
            "
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add another pet
          </button>
          <button
            type="button"
            onClick={editDetails}
            className="
              inline-flex h-12 items-center justify-center gap-2 rounded-full border
              border-[#4a4b8a] bg-white px-6 text-[15px] font-semibold text-kudlz-primary
              transition-colors hover:border-kudlz-primary hover:bg-[#f2f3f8]
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
            "
          >
            Edit passport details
          </button>
          <button
            type="button"
            onClick={onDone}
            className="
              group inline-flex h-12 items-center justify-center gap-2 rounded-full
              bg-kudlz-primary px-6 text-[15px] font-semibold text-white
              transition-colors hover:bg-kudlz-dark
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
            "
          >
            {doneLabel}
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              aria-hidden="true"
            />
          </button>
        </div>
      </motion.div>
    )
  }

  // ─── Form ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="
        overflow-hidden rounded-[24px] border border-[#f2f3f8] bg-white
        shadow-[0_18px_36px_-16px_rgba(24,26,105,0.18)]
      "
    >
      <div className="bg-kudlz-bg px-5 pb-5 pt-6 sm:px-7 sm:pb-6 sm:pt-7">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-kudlz-primary text-white">
              <PawPrint className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              {/* /onboarding's page.tsx already renders "Let's set up your pet" as the h1. */}
              <h2 className="kudlz-heading text-[21px] leading-tight sm:text-[25px]">
                Tell us about your pet
              </h2>
              <p className="mt-1.5 text-[14px] leading-snug text-[#5e5f97]">
                About a minute — and everything we show you gets better.
              </p>
            </div>
          </div>

          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="
                shrink-0 rounded-full border border-transparent px-3 py-1.5 text-[13px]
                font-semibold text-[#7e7fab] transition-colors
                hover:border-kudlz-border hover:bg-white hover:text-kudlz-primary
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
              "
            >
              Skip for now
            </button>
          )}
        </div>

        {/* Progress: one segment per step, filling as it is reached, and
            clickable backwards only — jumping forward would skip the
            validation Continue exists to enforce. The bar carries progress and
            the label carries meaning, so neither has to do both jobs at mobile
            width. */}
        <ol className="flex items-stretch gap-2 sm:gap-3">
          {STEPS.map((s, i) => {
            const done = i < step
            const active = i === step
            return (
              <li key={s.title} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => i < step && go(i)}
                  disabled={i >= step}
                  aria-current={active ? "step" : undefined}
                  className={`
                    w-full rounded-lg text-left
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                    focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
                    ${done ? "cursor-pointer" : "cursor-default"}
                  `}
                >
                  <span className="relative block h-1.5 overflow-hidden rounded-full bg-kudlz-border">
                    <motion.span
                      className={`absolute inset-y-0 left-0 rounded-full ${
                        done ? "bg-[#414284]" : "bg-kudlz-primary"
                      }`}
                      initial={false}
                      animate={{ width: done || active ? "100%" : "0%" }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                    />
                  </span>

                  <span className="mt-2 flex items-center gap-1.5">
                    <span
                      className={`
                        flex h-5 w-5 shrink-0 items-center justify-center rounded-full
                        text-[11px] font-bold transition-colors
                        ${
                          done
                            ? "bg-[#414284] text-white"
                            : active
                            ? "bg-kudlz-primary text-white"
                            : "bg-kudlz-surface text-[#9d9ec0]"
                        }
                      `}
                    >
                      {done ? <Check className="h-3 w-3" aria-hidden="true" /> : i + 1}
                    </span>
                    <span
                      className={`truncate text-[12px] font-semibold sm:text-[13px] ${
                        active
                          ? "text-kudlz-primary"
                          : done
                          ? "text-[#5e5f97]"
                          : "text-[#9d9ec0]"
                      }`}
                    >
                      <span className="hidden sm:inline">{s.title}</span>
                      <span className="sm:hidden">{active ? s.short : ""}</span>
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="border-t border-[#f2f3f8] p-5 sm:p-7">
        {error && (
          <div className="mb-5">
            <ErrorBanner message={error} />
          </div>
        )}

        {/*
          mode="wait" so the outgoing step is gone before the incoming one
          arrives — overlapping them makes the taller step jump the layout.
        */}
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={step}
            custom={direction}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {step === 0 && <StepBasicInfo form={form} patch={patch} />}
            {step === 1 && <StepBreedAge form={form} patch={patch} />}
            {step === 2 && <StepCoat form={form} patch={patch} />}
            {step === 3 && <StepDietLifestyle form={form} patch={patch} />}
            {step === 4 && <StepHealth form={form} patch={patch} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="border-t border-[#f2f3f8] bg-kudlz-bg p-5 sm:p-6">
        {/* aria-live so the reason Continue stays dimmed is announced, not only
            shown. */}
        <div aria-live="polite">
          {hint && (
            <p className="mb-3 text-[13.5px] font-medium text-[#7e7fab]">{hint}</p>
          )}
          {!hint && step === STEPS.length - 1 && (
            <p className="mb-3 flex items-center gap-1.5 text-[13.5px] font-medium text-[#7e7fab]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--kudlz-orange)]" aria-hidden="true" />
              Everything on this step is optional. Generate the passport whenever you&rsquo;re ready.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className="
                inline-flex h-12 items-center gap-1.5 rounded-full border border-transparent
                px-4 text-[15px] font-semibold text-[#5e5f97] transition-colors
                hover:border-kudlz-border hover:bg-white hover:text-kudlz-primary
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
              "
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <span />
          )}

          {/* Coat is optional end to end, so it offers Skip as well as Continue. */}
          {STEPS[step].title === "Coat" && (
            <button
              type="button"
              onClick={() => go(step + 1)}
              className="
                ml-auto inline-flex h-12 items-center rounded-full border border-transparent
                px-4 text-[15px] font-semibold text-[#5e5f97] transition-colors
                hover:border-kudlz-border hover:bg-white hover:text-kudlz-primary
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
              "
            >
              Skip
            </button>
          )}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => go(step + 1)}
              disabled={!canAdvance}
              className="
                group inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full
                bg-kudlz-primary px-7 text-[15px] font-semibold text-white transition-colors
                hover:bg-kudlz-dark
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
                disabled:cursor-not-allowed disabled:bg-[#cacbdd] disabled:hover:bg-[#cacbdd]
                sm:flex-none
              "
            >
              Continue
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                aria-hidden="true"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finish()}
              disabled={saving || !canAdvance}
              className="
                inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full
                bg-kudlz-primary px-7 text-[15px] font-semibold text-white transition-colors
                hover:bg-kudlz-dark
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-bg
                disabled:cursor-not-allowed disabled:opacity-70
                sm:flex-none
              "
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {savedId ? "Update passport" : "Generate pet passport"}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
