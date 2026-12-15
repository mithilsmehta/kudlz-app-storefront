"use client"

/**
 * The pet passport: a live preview of the onboarding form, drawn as a 3D card.
 *
 * The front fills in as the owner answers (photo, name, species, age, breed);
 * the back collects a "care stamp" for every allergy and personality tag. When
 * a new stamp is added the card flips to show it landing, then flips back.
 *
 * Pure CSS 3D — no WebGL — so it costs two transformed layers. Tilt follows a
 * mouse only; reduced-motion users get a still card and no auto-flip.
 */

import { CSSProperties, useEffect, useRef, useState } from "react"
import { useReducedMotion } from "framer-motion"
import { BadgeCheck, PawPrint, RotateCcw } from "@/components/icons"
import {
  allergyLabel,
  ageFromBirthday,
  approxAgeLabel,
  lifeStageLabel,
  NO_ALLERGIES,
  personalityLabel,
  petTypeLabel,
} from "@/lib/pets"
import { PetForm } from "./petForm"


function ageText(form: PetForm): string | null {
  if (form.ageMode === "exact") return ageFromBirthday(form.birthday)
  if (form.ageMode === "stage") return lifeStageLabel(form.lifeStage, form.type)
  return approxAgeLabel(form.approxAge)
}

/** Cover per species, from the department themes (pet-department/theme.ts): maroon for dogs, pale lavender for cats. */
export const COVERS: Record<"dog" | "cat", CSSProperties> = {
  // Both covers are light, so dark ink and the dark logo: warm brown for dogs, plum for cats.
  dog: {
    background: "#f7e5d2",
    color: "#4a2511",
    "--pp-border": "#ecd3b9",
    "--pp-panel": "rgba(74,37,17,.06)",
    "--pp-tag": "rgba(74,37,17,.08)",
    "--pp-ring": "#ffffff",
    "--pp-allergy": "#b4482f",
    "--pp-btn": "#4a2511",
    "--pp-btn-ink": "#ffffff",
  } as CSSProperties,
  cat: {
    background: "#e8e2f3",
    color: "#2e2242",
    "--pp-border": "#d6cdea",
    "--pp-panel": "rgba(46,34,66,.06)",
    "--pp-tag": "rgba(46,34,66,.08)",
    "--pp-ring": "#ffffff",
    "--pp-allergy": "#b4482f",
    "--pp-btn": "#2e2242",
    "--pp-btn-ink": "#ffffff",
  } as CSSProperties,
}

export const COVER_LOGO = "/images/logo/kudlz-logo-navy.svg"

const STAMP_COLOURS = ["#c0452a", "#2a9d90", "#7a4a2e", "#3d5a73", "#e8603b", "#74658a"]
const SPOTS = [[4, 2, -12], [50, 0, 8], [26, 30, -4], [2, 58, 10], [52, 54, -9], [28, 76, 6]]

export default function PetPassport({ form, issued = false }: { form: PetForm; issued?: boolean }) {
  const reduce = useReducedMotion()
  const [flipped, setFlipped] = useState(false)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [fresh, setFresh] = useState<string | null>(null)

  const stamps = [
    ...form.allergies.filter((a) => a !== NO_ALLERGIES).map(allergyLabel),
    ...form.personality.map(personalityLabel),
  ]

  // Flip to the back when a stamp is added, so the owner sees it land.
  const prevStamps = useRef(stamps)
  useEffect(() => {
    const added = stamps.find((s) => !prevStamps.current.includes(s))
    prevStamps.current = stamps
    if (!added || reduce) return
    setFresh(added)
    setFlipped(true)
    const t = setTimeout(() => setFlipped(false), 1700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamps.join("|"), reduce])

  const name = form.name.trim() || "Your pet"
  const photo = form.avatarPreview || form.avatarUrl
  const mrz = mrzLine(name, form.type)

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return
    const r = e.currentTarget.getBoundingClientRect()
    setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 })
  }

  const meta = [
    ["SPECIES", form.type ? petTypeLabel(form.type) : "—"],
    ["AGE", ageText(form) ?? "—"],
    ["BREED", form.breed.trim() || "—"],
  ]

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="w-full max-w-[340px] [perspective:1400px]"
        onPointerMove={onMove}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      >
        <div
          className="relative aspect-[0.68] w-full [transform-style:preserve-3d]"
          style={{
            transform: `rotateX(${-tilt.y * 14}deg) rotateY(${tilt.x * 20 + (flipped ? 180 : 0)}deg)`,
            transition: reduce ? "none" : "transform .8s cubic-bezier(.22,1,.36,1)",
          }}
        >
          {/* ── Front ── */}
          <div
            className="absolute inset-0 flex flex-col overflow-hidden rounded-[28px] p-6 border border-[var(--pp-border)] shadow-[0_40px_80px_-36px_rgba(74,37,17,.6)] [backface-visibility:hidden]"
            style={COVERS[form.type === "cat" ? "cat" : "dog"]}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.2em] opacity-85">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={COVER_LOGO} alt="Kudlz" className="h-7 w-auto" />
              <span>{passportNo(name, form.type)}</span>
            </div>
            <p className="mt-3 text-[11px] font-semibold tracking-[0.2em] opacity-60">PET PASSPORT</p>

            <div className="mx-auto mt-4 aspect-square w-[58%] overflow-hidden rounded-full bg-[#ffe6da] shadow-[0_0_0_6px_var(--pp-ring),0_0_0_12px_rgba(255,138,101,.25)]">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={photo} src={photo} alt="" className="h-full w-full animate-[fadeIn_.4s_ease-out] object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-kudlz-primary">
                  <PawPrint className="h-12 w-12" aria-hidden="true" />
                </span>
              )}
            </div>

            <p className="mt-5 break-words text-center font-display text-[28px] font-semibold leading-tight tracking-tight">
              {name}
            </p>

            <dl className="mt-auto grid grid-cols-3 gap-2">
              {meta.map(([k, v]) => (
                <div key={k} className="min-w-0 rounded-xl bg-[var(--pp-panel)] px-2.5 py-2">
                  <dt className="text-[10px] font-semibold tracking-[0.14em] opacity-60">{k}</dt>
                  <dd className="truncate text-[13.5px] font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <p aria-hidden="true" className="mt-3 overflow-hidden whitespace-nowrap font-mono text-[11px] tracking-[0.18em] opacity-40">
              {mrz}
            </p>

            {issued && (
              <span className="absolute right-5 top-[42%] flex h-[92px] w-[92px] rotate-[-14deg] flex-col items-center justify-center rounded-full border-[3px] border-dashed border-kudlz-coral text-center text-[12px] font-bold uppercase tracking-wider text-kudlz-coral motion-safe:animate-[stampIn_.55s_cubic-bezier(.34,1.56,.64,1)]">
                <BadgeCheck className="mb-1 h-5 w-5" aria-hidden="true" />
                Issued
              </span>
            )}

            {/* Holographic sheen that slides with the tilt. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-50 mix-blend-overlay"
              style={{
                background:
                  "linear-gradient(115deg,transparent 20%,rgba(255,138,101,.55) 35%,rgba(46,196,182,.5) 45%,rgba(255,241,207,.6) 55%,transparent 70%)",
                backgroundSize: "250% 250%",
                backgroundPosition: `${50 + tilt.x * 80}% ${50 + tilt.y * 80}%`,
              }}
            />
          </div>

          {/* ── Back ── */}
          <div className="absolute inset-0 overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#fff7ed,#fbeee2)] p-6 text-kudlz-primary shadow-[0_40px_80px_-36px_rgba(74,37,17,.6)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <p className="text-[14px] font-bold uppercase tracking-[0.14em] text-kudlz-coral-ink">Care stamps</p>
            <p className="mt-1 text-[13.5px] text-[#69635d]">From diet and personality. They shape what we show.</p>
            <div className="relative mt-4 h-[calc(100%-64px)]">
              {stamps.length ? (
                stamps.slice(0, SPOTS.length).map((s, i) => {
                  const [x, y, r] = SPOTS[i]
                  const c = STAMP_COLOURS[i % STAMP_COLOURS.length]
                  return (
                    <span
                      key={s}
                      className={`absolute flex h-[104px] w-[104px] items-center justify-center rounded-full border-[3px] border-dashed p-3 text-center text-[12px] font-bold uppercase leading-tight tracking-wide ${
                        s === fresh ? "motion-safe:animate-[stampIn_.55s_cubic-bezier(.34,1.56,.64,1)]" : ""
                      }`}
                      style={{ left: `${x}%`, top: `${y}%`, color: c, borderColor: c, ["--r" as string]: `${r}deg`, transform: `rotate(${r}deg)` }}
                    >
                      {s}
                    </span>
                  )
                })
              ) : (
                <span className="absolute inset-0 flex items-center justify-center rounded-[20px] border-2 border-dashed border-[#efe4d8] p-6 text-center text-[14px] text-[#a89f96]">
                  No stamps yet. Diet and personality on step 3 add them here.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13.5px] font-semibold text-kudlz-primary shadow-[0_8px_24px_-12px_rgba(74,37,17,.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Flip passport
      </button>

      <p className="max-w-[340px] text-center text-[12.5px] leading-relaxed text-[#69635d]">
        Please review each product&rsquo;s ingredients and description carefully before purchasing to ensure it is suitable for your pet and does not contain any known allergens.
      </p>
    </div>
  )
}

/** Decorative passport number, stable for a given name and species. */
export function passportNo(name: string, type: string | null) {
  let hash = 0
  for (const c of name + (type ?? "")) hash = (hash * 31 + c.charCodeAt(0)) % 9973
  return `KDZ-${String(hash).padStart(4, "0")}`
}

export const mrzLine = (name: string, type: string | null) =>
  `P<KDZ<${name.toUpperCase().replace(/\s/g, "<")}<<${(type ?? "pet").toUpperCase()}`.padEnd(44, "<")
