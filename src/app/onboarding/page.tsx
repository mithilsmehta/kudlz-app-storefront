"use client"

/**
 * Pet onboarding page.
 *
 * Reached automatically straight after registering (see app/register/page.tsx),
 * and directly from the profile page's "Add a pet".
 *
 * Guarded by useRequireAuth: pets belong to a customer, and every /store/pets
 * route derives the owner from the auth token, so an anonymous visitor has
 * nothing to save to. Signing in first and coming back is better than letting
 * someone fill three steps and only then discover they need an account.
 *
 * `?next=` carries whatever the customer was originally trying to reach before
 * registration interrupted them. Both "Skip for now" and "Start Exploring" go
 * there, so being shown this form never costs someone their place — a customer
 * who was mid-checkout lands back in checkout, not on a dead end.
 *
 * The shell follows the storefront's page pattern — cream ground, breadcrumb,
 * eyebrow pill, kudlz-heading hero — the same one /shop-by-brand and /profile
 * use, so arriving here does not feel like leaving the site.
 */

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import { Lock, PawPrint } from "@/components/icons"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import PetOnboarding from "@/components/onboarding/PetOnboarding"
import PetPassport from "@/components/onboarding/PetPassport"
import { emptyPetForm, PetForm } from "@/components/onboarding/petForm"
import Spinner from "@/components/Spinner"
import { useRequireAuth } from "@/lib/useRequireAuth"

/**
 * Only same-origin paths are honoured. Without this, `?next=//evil.example`
 * would be read by the browser as a protocol-relative URL and turn our own
 * redirect into an off-site one. Mirrors the check in register/page.tsx.
 */
const safeNext = (raw: string | null): string =>
  raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/profile"

function Onboarding() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isReady } = useRequireAuth()
  const [form, setForm] = useState<PetForm>(emptyPetForm)
  const [issued, setIssued] = useState(false)

  const next = safeNext(searchParams.get("next"))

  if (!isReady) {
    return (
      <div className="flex min-h-[60vh] justify-center bg-kudlz-bg py-16">
        <Spinner className="h-8 w-8 text-kudlz-primary" label="Loading" />
      </div>
    )
  }

  return (
    <div className="bg-kudlz-bg text-[#252672]">
      <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-8 lg:px-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "My Profile", href: "/profile" },
            { label: "Add a pet" },
          ]}
        />

        {/* ======================================================
            HERO
        ====================================================== */}
        <header className="onboarding-header mb-7 mt-2 sm:mb-9">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-kudlz-surface px-3 py-1.5 text-[12.5px] font-semibold text-kudlz-primary">
            <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
            Your pet&rsquo;s passport
          </p>
          <h1 className="kudlz-heading mb-3 text-[28px] leading-[1.15] sm:text-[34px] lg:text-[38px]">
            Let&rsquo;s issue{" "}
            {form.name.trim() ? (
              <span className="text-kudlz-coral-ink">{form.name.trim()}&rsquo;s</span>
            ) : (
              "your pet’s"
            )}{" "}
            passport
          </h1>
          <p className="max-w-[54ch] text-[16px] leading-relaxed text-[#5e5f97] sm:text-[16.5px]">
            Answer a few questions and we&rsquo;ll issue the passport at the end. Once it&rsquo;s
            issued, the whole store starts fitting your pet instead of the average one.
          </p>
        </header>

        <div className={`grid gap-6 pb-10 ${issued ? "lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10" : ""}`}>
          <div>
            <PetOnboarding
              onDone={() => router.replace(next)}
              onChange={(f) => {
                setForm(f)
                // "Add another pet" resets the form, so the next passport starts unissued.
                if (!f.type) setIssued(false)
              }}
              onPetSaved={() => setIssued(true)}
              /*
               * `replace`, not `push`: this page is a one-time step in a flow, and
               * leaving it in history means Back from the destination drops the
               * customer into a form they have already finished.
               */
              doneLabel={next === "/profile" ? "See my profile" : "Continue"}
            />

            {/* The reassurance the rail carries, for the layout below `lg`
                where the rail is not rendered. */}
            <p className={`mt-5 flex items-center justify-center gap-1.5 text-[13px] text-[#7e7fab] ${issued ? "lg:hidden" : ""}`}>
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Private to your account — edit or delete any time.
            </p>
          </div>

          {/* The passport is kept back while the pet is being added and shown once
              it is issued ("Your pet passport is ready"): beside the card on wide
              screens, above it on narrow ones. */}
          <aside className={issued ? "order-first lg:order-none" : "hidden"}>
            <div className="lg:sticky lg:top-28">
              <PetPassport form={form} issued={issued} />
              <p className="mt-5 hidden items-start justify-center gap-2 text-center text-[12.5px] leading-relaxed text-[#7e7fab] lg:flex">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Private to your account. Edit or delete it any time.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] justify-center bg-kudlz-bg py-16">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      }
    >
      <Onboarding />
    </Suspense>
  )
}
