"use client"

/**
 * Consult Now (online vet consultation), front end only.
 *
 * The consultation APIs and the video provider are not ready yet, so this is a
 * preview of the screens: nothing entered here is sent anywhere, there is no
 * payment and no fee is shown. When the APIs exist:
 *   - "review" → POST /store/consultations { pet_id, concern, consent }
 *   - fee + Razorpay checkout go between "review" and "requested"
 *   - "requested" polls GET /store/consultations/:id for the status
 *   - "Your consultations" lists GET /store/consultations
 * The iOS and Android apps show the same steps (app/consult-now.tsx).
 */

import Link from "next/link"
import { useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  FileText,
  Info,
  LogIn,
  PawPrint,
  Stethoscope,
  Video,
} from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import { useActivePet } from "@/context/ActivePetContext"
import type { Pet } from "@/lib/api"
import { petTypeLabel } from "@/lib/pets"

type Step = "intro" | "login" | "pet" | "concern" | "review" | "requested"

const HELP_TOPICS = ["Skin and coat", "Tummy upset", "Behaviour", "Diet and nutrition", "Vaccination advice", "General check-up"]
const CONCERNS = [...HELP_TOPICS, "Something else"]
const SINCE = ["Today", "2–3 days", "About a week", "Longer"]
const MIN_DESCRIPTION = 10

const HOW_IT_WORKS = [
  { title: "Choose your pet", body: "Pick the pet the consultation is for.", Icon: PawPrint },
  { title: "Tell us what's wrong", body: "Describe what's happening and since when.", Icon: FileText },
  { title: "Talk to a vet on video", body: "A qualified vet joins you on a video call.", Icon: Video },
  { title: "Notes and prescription saved to the Wellness Book", body: "Everything the vet shares stays with your pet's records.", Icon: Stethoscope },
]

const PRIMARY =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-kudlz-primary px-7 text-[15px] font-semibold text-white transition-colors hover:bg-kudlz-dark disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2"
const SECONDARY =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#d5d6e4] bg-white px-7 text-[15px] font-semibold text-kudlz-primary transition-colors hover:border-kudlz-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2"
const CARD = "rounded-[24px] border border-[#e2e3ec] bg-white p-6 sm:p-8"
const chip = (on: boolean) =>
  `rounded-full border px-4 py-2 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary ${
    on ? "border-kudlz-primary bg-kudlz-primary text-white" : "border-[#d5d6e4] bg-white text-[#4f518d] hover:border-kudlz-primary"
  }`

function PreviewNotice() {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-[#f2f3f8] px-4 py-3 text-[14px] leading-6 text-[#4f518d]">
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        <strong className="font-semibold text-kudlz-primary">Preview:</strong> vet consultations aren&apos;t live yet, so nothing you enter here is sent.
      </span>
    </p>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#4f518d] hover:text-kudlz-primary">
      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      Back
    </button>
  )
}

function StepHead({ n, title, onBack }: { n?: number; title: string; onBack?: () => void }) {
  return (
    <div className="mb-6">
      {onBack && <BackButton onClick={onBack} />}
      {n && <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.16em] text-[#7e7fab]">Step {n} of 3</p>}
      <h2 className="kudlz-heading mt-1 text-[26px] leading-tight md:text-[30px]">{title}</h2>
    </div>
  )
}

function PetAvatar({ pet, size = 56 }: { pet: Pet; size?: number }) {
  return pet.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={pet.avatar_url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-[#f2f3f8] text-kudlz-primary" style={{ width: size, height: size }}>
      <PawPrint className="h-6 w-6" aria-hidden="true" />
    </span>
  )
}

export default function ConsultNow() {
  const { user, isLoading: authLoading } = useAuth()
  const { pets, activePet, isLoading: petsLoading } = useActivePet()

  const [step, setStep] = useState<Step>("intro")
  const [petId, setPetId] = useState<string | null>(null)
  const [concern, setConcern] = useState<string | null>(null)
  const [description, setDescription] = useState("")
  const [since, setSince] = useState<string | null>(null)
  const [consent, setConsent] = useState(false)
  const [touched, setTouched] = useState(false)

  const pet = pets.find((p) => p.id === petId) ?? null
  const leadName = user && activePet ? `${activePet.name}'s` : "your pet's"
  const descriptionOk = description.trim().length >= MIN_DESCRIPTION
  const concernOk = Boolean(concern && descriptionOk && since && consent)

  const go = (next: Step) => {
    setStep(next)
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" })
  }
  const start = () => {
    if (!user) return go("login")
    if (!petId && activePet) setPetId(activePet.id)
    go("pet")
  }
  const reset = () => {
    setPetId(null)
    setConcern(null)
    setDescription("")
    setSince(null)
    setConsent(false)
    setTouched(false)
    go("intro")
  }

  return (
    <div className="kudlz-container py-10 md:py-16">
      <div className="mx-auto max-w-[880px]">
        {step === "intro" && (
          <>
            <section className="relative isolate overflow-clip rounded-[36px] bg-kudlz-primary px-6 py-12 text-white sm:px-10 md:px-14 md:py-16">
              <div aria-hidden="true" className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#545691] opacity-40 blur-3xl" />
              <p className="inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.16em] text-[#b1b2cd]">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Consult Now
              </p>
              <h1 className="kudlz-heading mt-3 text-[32px] leading-[1.08] !text-white md:text-[44px]">Talk to a vet from home</h1>
              <p className="mt-4 max-w-[560px] text-[16px] leading-7 text-white/80 md:text-[17px] md:leading-8">
                Video consultations with qualified vets, with {leadName} health records shared so you don&apos;t have to repeat yourself.
              </p>
              <button type="button" onClick={start} className="mt-8 inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white px-8 text-[16px] font-semibold text-kudlz-primary transition-colors hover:bg-[#f2f3f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-kudlz-primary">
                Start a consultation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>

            <div className="mt-6">
              <PreviewNotice />
            </div>

            <section className="mt-10">
              <h2 className="kudlz-heading text-[24px] md:text-[28px]">How it works</h2>
              <ol className="mt-5 grid gap-4 sm:grid-cols-2">
                {HOW_IT_WORKS.map(({ title, body, Icon }, i) => (
                  <li key={title} className="flex gap-4 rounded-[20px] border border-[#e2e3ec] bg-white p-5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f2f3f8] text-kudlz-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-[12px] font-bold uppercase tracking-[0.14em] text-[#7e7fab]">Step {i + 1}</span>
                      <span className="mt-0.5 block text-[16px] font-semibold text-kudlz-primary">{title}</span>
                      <span className="mt-1 block text-[14px] leading-6 text-[#5f6090]">{body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="mt-10">
              <h2 className="kudlz-heading text-[24px] md:text-[28px]">Vets can help with</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {HELP_TOPICS.map((topic) => (
                  <li key={topic} className="rounded-full bg-[#f2f3f8] px-4 py-2 text-[14px] font-medium text-[#4f518d]">
                    {topic}
                  </li>
                ))}
              </ul>
            </section>

            <p className="mt-10 flex items-start gap-3 rounded-[20px] border border-[#f5c9a3] bg-[#fff4ea] p-5 text-[15px] leading-6 text-[#7a3d00]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-semibold">Not for emergencies.</strong> If your pet is badly hurt, can&apos;t breathe, or has collapsed, go to the nearest vet clinic straight away.
              </span>
            </p>

            <section className="mt-10">
              <h2 className="kudlz-heading text-[24px] md:text-[28px]">Your consultations</h2>
              <div className="mt-4 rounded-[20px] border border-dashed border-[#d5d6e4] p-8 text-center text-[15px] leading-6 text-[#5f6090]">
                No consultations yet. Ones you start will appear here with the vet&apos;s notes.
              </div>
            </section>
          </>
        )}

        {step === "login" && (
          <div className={CARD}>
            <BackButton onClick={() => go("intro")} />
            <div className="mt-6 flex flex-col items-center text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-[#f2f3f8] text-kudlz-primary">
                <LogIn className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="kudlz-heading mt-4 text-[26px]">Log in to consult a vet</h2>
              <p className="mt-2 max-w-sm text-[15px] leading-6 text-[#5f6090]">We use your pet&apos;s profile and Wellness Book so the vet has the full picture.</p>
              <Link href={`/login?next=${encodeURIComponent("/consult-now")}`} className={`mt-6 ${PRIMARY}`}>
                Log in
              </Link>
            </div>
            <div className="mt-8">
              <PreviewNotice />
            </div>
          </div>
        )}

        {step === "pet" && (
          <div className={CARD}>
            <StepHead n={1} title="Who is this consultation for?" onBack={() => go("intro")} />
            {authLoading || petsLoading ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {[0, 1].map((i) => (
                  <span key={i} className="h-[88px] animate-pulse rounded-[18px] bg-[#f2f3f8]" />
                ))}
              </div>
            ) : pets.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-[#d5d6e4] p-8 text-center">
                <p className="text-[16px] font-semibold text-kudlz-primary">Add a pet first</p>
                <p className="mt-1 text-[14px] text-[#5f6090]">The vet sees your pet&apos;s profile during the consultation.</p>
                <Link href="/onboarding" className={`mt-5 ${PRIMARY}`}>
                  Add a pet
                </Link>
              </div>
            ) : (
              <div role="radiogroup" aria-label="Choose a pet" className="grid gap-3 sm:grid-cols-2">
                {pets.map((p) => {
                  const on = p.id === petId
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPetId(p.id)}
                      className={`flex items-center gap-4 rounded-[18px] border-2 p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary ${
                        on ? "border-kudlz-primary bg-[#f2f3f8]" : "border-[#e2e3ec] bg-white hover:border-[#b1b2cd]"
                      }`}
                    >
                      <PetAvatar pet={p} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold text-kudlz-primary">{p.name}</span>
                        <span className="block truncate text-[14px] text-[#5f6090]">{p.breed || petTypeLabel(p.type)}</span>
                      </span>
                      {on && (
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-kudlz-primary text-white">
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
            <div className="mt-8 flex justify-end">
              <button type="button" disabled={!pet} onClick={() => go("concern")} className={PRIMARY}>
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-6">
              <PreviewNotice />
            </div>
          </div>
        )}

        {step === "concern" && pet && (
          <div className={CARD}>
            <StepHead n={2} title={`What's bothering ${pet.name}?`} onBack={() => go("pet")} />

            <fieldset>
              <legend className="text-[15px] font-semibold text-kudlz-primary">Concern</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {CONCERNS.map((c) => (
                  <button key={c} type="button" aria-pressed={concern === c} onClick={() => setConcern(c)} className={chip(concern === c)}>
                    {c}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="mt-7 block">
              <span className="text-[15px] font-semibold text-kudlz-primary">Describe what&apos;s happening</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => setTouched(true)}
                rows={5}
                maxLength={1000}
                placeholder="For example: scratching his ears a lot since Sunday, and one ear smells."
                aria-invalid={touched && !descriptionOk}
                className="mt-2 block w-full rounded-2xl border border-[#d5d6e4] bg-white px-4 py-3 text-[15px] leading-6 text-kudlz-primary placeholder:text-[#a4a5c4] focus:border-kudlz-primary focus:outline-none focus:ring-2 focus:ring-kudlz-primary/20"
              />
              <span className={`mt-1.5 block text-[13px] ${touched && !descriptionOk ? "text-[#c0392b]" : "text-[#7e7fab]"}`}>
                {touched && !descriptionOk ? `Please write at least ${MIN_DESCRIPTION} characters.` : "A few lines help the vet prepare."}
              </span>
            </label>

            <fieldset className="mt-7">
              <legend className="text-[15px] font-semibold text-kudlz-primary">Since when?</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {SINCE.map((s) => (
                  <button key={s} type="button" aria-pressed={since === s} onClick={() => setSince(s)} className={chip(since === s)}>
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-2xl bg-[#f2f3f8] p-4">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--k-primary))]" />
              <span className="text-[14.5px] leading-6 text-[#4f518d]">
                I agree to share {pet.name}&apos;s profile and Wellness Book records with the vet for this consultation.
              </span>
            </label>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                disabled={!concernOk}
                onClick={() => {
                  setTouched(true)
                  if (concernOk) go("review")
                }}
                className={PRIMARY}
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-6">
              <PreviewNotice />
            </div>
          </div>
        )}

        {step === "review" && pet && (
          <div className={CARD}>
            <StepHead n={3} title="Check and request" onBack={() => go("concern")} />
            <div className="flex items-center gap-4 rounded-[18px] bg-[#f2f3f8] p-4">
              <PetAvatar pet={pet} />
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-kudlz-primary">{pet.name}</span>
                <span className="block text-[14px] text-[#5f6090]">{pet.breed || petTypeLabel(pet.type)}</span>
              </span>
            </div>
            <dl className="mt-5 divide-y divide-dashed divide-[#d5d6e4] text-[15px]">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#7e7fab]">Concern</dt>
                <dd className="text-right font-medium text-kudlz-primary">{concern}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#7e7fab]">Since when</dt>
                <dd className="text-right font-medium text-kudlz-primary">{since}</dd>
              </div>
              <div className="py-3">
                <dt className="text-[#7e7fab]">What&apos;s happening</dt>
                <dd className="mt-1 whitespace-pre-line font-medium leading-6 text-kudlz-primary">{description.trim()}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-2xl border border-dashed border-[#d5d6e4] p-4 text-[14px] leading-6 text-[#5f6090]">
              The consultation fee and payment will appear here once consultations go live.
            </p>
            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => go("concern")} className={SECONDARY}>
                Back
              </button>
              <button type="button" onClick={() => go("requested")} className={PRIMARY}>
                Request consultation
              </button>
            </div>
            <div className="mt-6">
              <PreviewNotice />
            </div>
          </div>
        )}

        {step === "requested" && pet && (
          <div className={CARD}>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-[#f2f3f8] text-kudlz-primary">
              <Stethoscope className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="kudlz-heading mt-4 text-[26px] md:text-[30px]">Connecting you to a vet</h2>
            <ol className="mt-6">
              {[
                { label: "Request received", done: true },
                { label: "Vet assigned", done: false },
                { label: "Video consultation", done: false },
                { label: `Notes and prescription in ${pet.name}'s Wellness Book`, done: false },
              ].map((s, i, all) => (
                <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < all.length - 1 && <span aria-hidden="true" className="absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 bg-[#e2e3ec]" />}
                  <span
                    className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                      s.done ? "bg-kudlz-primary text-white" : "border-2 border-[#d5d6e4] bg-white"
                    }`}
                  >
                    {s.done && <Check className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <span className="pt-0.5">
                    <span className={`block text-[15.5px] font-semibold ${s.done ? "text-kudlz-primary" : "text-[#7e7fab]"}`}>{s.label}</span>
                    <span className="block text-[13px] text-[#a4a5c4]">{s.done ? "Done" : "Waiting"}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8">
              <PreviewNotice />
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={reset} className={SECONDARY}>
                Back to Consult Now
              </button>
              <Link href={`/kudlz-care?pet=${encodeURIComponent(pet.id)}&section=overview#wellness`} className={PRIMARY}>
                Open Wellness Book
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
