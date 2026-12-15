"use client"

/**
 * The frame every step of the login/signup/verification flow sits in.
 *
 * One component rather than a wrapper repeated per step, because the flow is a
 * sequence of screens that differ only in their content: the same ground, the
 * same card, the same back affordance in the same place. Keeping the chrome here
 * means a step file is only ever its own question.
 *
 * WHY THE DESKTOP LAYOUT IS SPLIT
 *
 * A 420px card centered in the viewport is right on a phone and wrong on a
 * monitor, where it leaves most of the screen as empty cream and the form reads
 * as though it were dropped on the page. On lg and up the card becomes two
 * columns: a brand panel that puts the dead space to work, and the form beside
 * it at the width it always wanted. Below lg the panel is dropped rather than
 * stacked — on a phone it would only be something to scroll past to reach the
 * fields.
 *
 * WHY THE CHROME OWNS THE RHYTHM
 *
 * `progress` and `onBack` are props rather than things a step renders into
 * `children`. When the progress bar lived in the children, steps disagreed
 * about where it went — most put it above their form, one put it above its own
 * subtitle — so the title, the subtitle and the bar sat at different heights
 * from screen to screen and the flow appeared to shift as you moved through it.
 * Here the order is fixed for every step: controls, title, subtitle, content.
 *
 * The look is the storefront's existing one — cream ground, KUDLZ wordmark, a
 * white card with the familiar border, brown primary action, green links. The
 * layout changed; the theme did not, so arriving here from anywhere else on the
 * site looks like the same site.
 */

import Link from "next/link"
import Image from "next/image"

import { ChevronLeft, Award, Shield, Truck } from "@/components/icons"

/**
 * The storefront palette, named by role so a step never hardcodes a hex.
 * Values are the ones app/login/page.tsx and the rest of the site already use.
 */
export const AUTH_COLORS = {
  ground: "#f2f3f8",
  surface: "#ffffff",
  ink: "#00025a",
  muted: "#5e5f97",
  faint: "#7e7fab",
  hint: "#9495ba",
  line: "#f2f3f8",
  field: "#e3e4ed",
  action: "#00025a",
  actionHover: "#00025a",
  accent: "#00025a",
  chip: "#f2f3f8",
} as const

/** Shared focus treatment, so every input in the flow lights up the same way. */
const FOCUS = "focus:border-[#4e508d] focus:ring-2 focus:ring-[#4e508d]/15"

/**
 * Reassurance on the brand panel. Taken from the homepage's TrustBadges rather
 * than written here, so the two never drift into making different promises.
 */
const REASSURANCE = [
  { Icon: Award, label: "Authentic products" },
  { Icon: Truck, label: "Fast delivery" },
  { Icon: Shield, label: "Expert guidance" },
]

/**
 * The desktop-only half of the card. Purely decorative and inert: it holds no
 * controls, so dropping it under lg costs a shopper nothing.
 */
function BrandPanel() {
  return (
    <aside
      className="auth-story relative hidden flex-col justify-between overflow-hidden bg-kudlz-bg p-8 lg:flex"
      aria-hidden="true"
    >
      <div>
        <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-[var(--kudlz-orange)]">
          All Heart . All Paws . All Yours
        </p>

        <h2 className="kudlz-heading mt-3 max-w-[16ch] text-[25px] leading-[1.22] text-kudlz-primary">
          Better care for your companions.
        </h2>

        <p className="mt-2.5 max-w-[34ch] text-[14px] leading-relaxed text-[#5e5f97]">
          The dog &amp; cat care brand from the Charwaha family.
        </p>

        <ul className="mt-6 space-y-2.5">
          {REASSURANCE.map(({ Icon, label }) => (
            <li key={label} className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white">
                <Icon className="h-[15px] w-[15px] text-[var(--kudlz-orange)]" />
              </span>
              <span className="text-[14px] font-medium text-[#252672]">
                {label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* A dog and cat together in KUDLZ-style outfits. Bottom-aligned so they
          sit on the panel's floor rather than float in it. */}
      <div className="auth-story-art pointer-events-none relative mt-8 h-[220px] xl:h-[260px]">
        <Image
          src="/images/hero/dog-cat.webp"
          alt=""
          fill
          sizes="300px"
          className="object-contain object-bottom"
        />
      </div>
    </aside>
  )
}

export default function AuthShell({
  onBack,
  title,
  subtitle,
  progress,
  children,
  footer,
  wide = false,
}: {
  /** Omitted on the first screen, where there is nothing to go back to. */
  onBack?: () => void
  title: string
  subtitle?: React.ReactNode
  /** An <AuthProgress/>, placed by the shell so every step agrees on where it sits. */
  progress?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  /**
   * For a screen with many fields (signup): a wider form column so fields can
   * pair up, and no second wordmark, since the site header already carries one.
   * Together they keep the whole form above the fold on a laptop.
   */
  wide?: boolean
}) {
  /* Reserved whether or not either is present, so the title does not jump
     between a step that has a back button and one that does not. */
  const hasControls = Boolean(onBack || progress)

  return (
    /*
     * Not min-h-screen. These pages render inside the site chrome, so centring
     * against the full viewport height pushed the card down by the height of
     * the announcement bar and the nav and left a band of empty cream above it.
     * Padding instead: the card sits where the page actually starts.
     */
    <div className={`auth-shell flex flex-col items-center bg-kudlz-bg px-4 ${wide ? "py-6 sm:py-8" : "py-8 sm:py-12"}`}>
      <div className={`w-full ${wide ? "max-w-[620px] lg:max-w-[1040px]" : "max-w-[420px] lg:max-w-[920px]"}`}>
        {/* ------- HEADER -------
            The wordmark, centered at every width. */}

        {!wide && (
        <Link
          href="/"
          aria-label="Kudlz, go to homepage"
          className="mx-auto mb-5 block w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e508d]/40 sm:mb-6"
        >
          <Image
            src="/images/logo/kudlz-logo-navy.svg"
            alt="Kudlz"
            width={1303}
            height={378}
            priority
            className="h-[54px] w-auto sm:h-[59px]"
          />
        </Link>
        )}

        <div
          className={`
            auth-card overflow-hidden rounded-[22px] border border-[#f2f3f8] bg-white
            shadow-[0_24px_60px_-42px_rgba(16,18,101,0.4)]
            lg:grid
            ${wide ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,620px)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)]"}
          `}
        >
          <BrandPanel />

          <div className="auth-form relative p-6 sm:p-8 lg:flex lg:flex-col lg:justify-center">
            {hasControls && (
              <div className="mb-5 flex min-h-[28px] items-center gap-3">
                {onBack ? (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label="Go back"
                    className="-ml-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#f2f3f8]"
                  >
                    <ChevronLeft
                      className="h-[18px] w-[18px] text-[#5e5f97]"
                      aria-hidden="true"
                    />
                  </button>
                ) : null}

                {/* Takes the rest of the row whether or not there is a bar, so
                    the back button keeps its place either way. */}
                <div className="min-w-0 flex-1">{progress}</div>
              </div>
            )}

            <h1 className="kudlz-heading text-center text-[24px] text-kudlz-primary sm:text-[27px]">
              {title}
            </h1>

            {subtitle && (
              <p className="mx-auto mt-1.5 max-w-[38ch] text-center text-[14.5px] leading-relaxed text-[#5e5f97] sm:text-[15px]">
                {subtitle}
              </p>
            )}

            <div className="mt-5 sm:mt-6">{children}</div>
          </div>
        </div>

        {footer && <div className="mt-4 sm:mt-5">{footer}</div>}
      </div>
    </div>
  )
}

/** The one primary action per screen. Full width, because there is only ever one. */
export function AuthButton({
  children,
  disabled,
  type = "submit",
  onClick,
}: {
  children: React.ReactNode
  disabled?: boolean
  type?: "submit" | "button"
  onClick?: () => void
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="auth-action flex h-[50px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-primary disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  )
}

/** Labelled text input, matching the storefront's shared FormField styling. */
export function AuthField({
  label,
  hint,
  className = "",
  ...inputProps
}: {
  label: string
  hint?: React.ReactNode
  className?: string
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[14px] font-semibold text-kudlz-primary">
        {label}
      </span>
      <input
        {...inputProps}
        className={`h-[48px] w-full rounded-[10px] border border-[#e3e4ed] bg-white px-3.5 text-[15px] font-medium text-[#101264] outline-none transition-colors placeholder:text-[#a0a1c1] ${FOCUS}`}
      />
      {hint && (
        <span className="mt-1.5 block text-xs leading-relaxed text-[#7e7fab]">
          {hint}
        </span>
      )}
    </label>
  )
}

/** The bare input styling, for the one field that needs its own wrapper (phone). */
export const authInputClass = `h-[48px] w-full rounded-[10px] border border-[#e3e4ed] bg-white px-3.5 text-[15px] font-medium text-[#101264] outline-none transition-colors placeholder:text-[#a0a1c1] ${FOCUS}`

/**
 * Progress across the registration steps.
 *
 * Deliberately a bar rather than numbered dots: the steps are short and the
 * useful information is "nearly there", not "this is step four of six".
 *
 * Carries no outer margin — AuthShell places it, so that every step in the flow
 * has it at the same height.
 */
export function AuthProgress({ step, total }: { step: number; total: number }) {
  const pct = Math.round((step / total) * 100)
  return (
    <div
      className="h-[3px] w-full overflow-hidden rounded-full bg-[#f2f3f8]"
      role="progressbar"
      aria-valuenow={step}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={`Step ${step} of ${total}`}
    >
      <div
        className="h-full rounded-full bg-kudlz-primary transition-[width] duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
