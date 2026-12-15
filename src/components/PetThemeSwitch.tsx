"use client"

/**
 * "See it like a pet": inline Dog · Cat · Parent buttons beside Offers in the
 * desktop nav, and a compact menu of the same in the phone header. Dogs or Cats shows the
 * whole site as that pet sees it: ActivePetContext stores the pick
 * (`petView`, in localStorage, so it lasts across pages and visits) and sets
 * <html data-pet>, which swaps the brand colours for the pet's vision palette
 * and filters photos (globals.css PET THEME, PetVisionFilters). Parent mode is
 * the shop in true colour, the default.
 */

import { useEffect, useId, useRef, useState } from "react"

import { Cat, Check, ChevronDown, Dog, Eye, User } from "@/components/icons"
import { useActivePet } from "@/context/ActivePetContext"
import { usePageCopy } from "@/lib/useSiteContent"

const MODES = [
  { view: null, label: "Parent", Icon: User, hint: "True colour, as you see it" },
  { view: "dogs", label: "Dogs", Icon: Dog, hint: "Through a dog's eyes" },
  { view: "cats", label: "Cats", Icon: Cat, hint: "Through a cat's eyes" },
] as const

/* The desktop nav's inline control, in the header design's order and singular labels. */
const SEGMENTS = [
  { ...MODES[1], label: "Dog" },
  { ...MODES[2], label: "Cat" },
  MODES[0],
]

export default function PetThemeSwitch({
  className = "",
  variant = "menu",
}: {
  className?: string
  /** "menu" is the compact dropdown (phone header); "segmented" shows every mode inline (desktop nav). */
  variant?: "menu" | "segmented"
}) {
  const { petVision, setPetView } = useActivePet()
  // Every word of the switch from Strapi (Page Text "Header & footer"); MODES keeps the built-in text.
  const t = usePageCopy("site")
  const labelOf = (view: (typeof MODES)[number]["view"], singular = false) =>
    view === "dogs" ? (singular ? t("site.view-dog", "Dog") : t("site.view-dogs", "Dogs"))
      : view === "cats" ? (singular ? t("site.view-cat", "Cat") : t("site.view-cats", "Cats"))
      : t("site.view-parent", "Parent")
  const hintOf = (view: (typeof MODES)[number]["view"]) =>
    view === "dogs" ? t("site.view-dogs-hint", "Through a dog's eyes")
      : view === "cats" ? t("site.view-cats-hint", "Through a cat's eyes")
      : t("site.view-parent-hint", "True colour, as you see it")
  const seeShopAs = t("site.view-see-shop-as", "See the shop as")
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  const current = MODES.find((m) => m.view === petVision) ?? MODES[0]

  /* Close on a click outside or Escape (focus goes back to the button). */
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const choose = (view: (typeof MODES)[number]["view"]) => {
    setOpen(false)
    buttonRef.current?.focus()
    if (view !== petVision) {
      const root = document.documentElement
      // Homepage vision uses composited scene filters. A universal transition
      // would also ease every frame of the marker and pet animations.
      if (!root.hasAttribute("data-home-vision")) {
        root.classList.add("pet-theme-fading")
        window.setTimeout(() => root.classList.remove("pet-theme-fading"), 600)
      }
    }
    // Parent only drops the vision colours; the homepage keeps its Dog / Cat pick.
    setPetView(view)
  }

  const announce = (
    <p className="sr-only" aria-live="polite">
      {petVision ? t("site.view-showing", "Showing the shop as {pets} see it.").replace("{pets}", petVision) : t("site.view-parent-mode", "Parent mode: the shop in true colour.")}
    </p>
  )

  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label={seeShopAs}
        className={`flex h-9 shrink-0 items-center gap-2 rounded-full bg-kudlz-surface py-1 pl-3 pr-1 ${className}`}
      >
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-semibold text-kudlz-primary">
          <Eye className="h-4 w-4 text-kudlz-muted" aria-hidden="true" />
          {t("site.view-see-it-like-a", "See it like a")}
        </span>
        <span className="flex h-7 items-center rounded-full bg-white">
          {SEGMENTS.map(({ view, label, Icon }) => {
            const on = petVision === view
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                title={hintOf(view)}
                onClick={() => choose(view)}
                className={`flex h-7 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-coral-ink ${
                  on ? "bg-kudlz-primary text-white" : "text-kudlz-muted hover:text-kudlz-primary"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {labelOf(view, true)}
              </button>
            )
          })}
        </span>
        {announce}
      </div>
    )
  }

  return (
    <div ref={rootRef} className={`relative shrink-0 ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-8 items-center gap-1.5 rounded-full px-3 max-lg:gap-1 max-lg:px-2 text-[13.5px] font-semibold text-kudlz-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-coral-ink ${
          open ? "bg-kudlz-surface" : "bg-kudlz-surface/60 hover:bg-kudlz-surface"
        }`}
      >
        <Eye className="h-3.5 w-3.5 text-kudlz-faint" aria-hidden="true" />
        {/* Icon-only on a phone, where the header row is tight. */}
        <span className="max-lg:sr-only">{t("site.view-see-it-like-a-pet", "See it like a pet")}</span>
        <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 shadow-[0_1px_3px_rgb(var(--k-primary)/0.18)]">
          <current.Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="max-lg:sr-only">{labelOf(current.view)}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-kudlz-faint motion-safe:transition-transform motion-safe:duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={seeShopAs}
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-kudlz-border bg-white p-1.5 shadow-[0_16px_40px_-12px_rgb(var(--k-primary)/0.35)] motion-safe:animate-menu-in"
        >
          {MODES.map(({ view, label, Icon }) => {
            const on = petVision === view
            return (
              <button
                key={label}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                onClick={() => choose(view)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-coral-ink ${
                  on ? "bg-kudlz-coral-light" : "hover:bg-kudlz-surface/60"
                }`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-kudlz-primary shadow-[inset_0_0_0_1px_rgb(var(--k-border))]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-kudlz-primary">{labelOf(view)}</span>
                  <span className="block text-[12.5px] text-kudlz-muted">{hintOf(view)}</span>
                </span>
                {on && <Check className="h-4 w-4 shrink-0 text-kudlz-coral-ink" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      )}

      {announce}
    </div>
  )
}
