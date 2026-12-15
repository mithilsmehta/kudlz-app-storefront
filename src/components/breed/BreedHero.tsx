import type { ComponentType, SVGProps } from "react"

import BreedAvatar from "@/components/breed/BreedAvatar"
import { getPageCopy } from "@/lib/strapi"
import Breadcrumbs from "@/components/products/Breadcrumbs"
import { Activity, ArrowRight, Check, Ruler, Scale, Scissors } from "@/components/icons"
import type { BreedProfile } from "@/lib/breeds"

type Icon = ComponentType<SVGProps<SVGSVGElement>>

/**
 * Registry traits are written in a fixed order (size, weight, coat, energy),
 * so a four-trait list gets labels and icons. Anything else (a CMS override
 * with its own list) still renders, just without the labels.
 */
const TRAIT_SLOTS: { label: string; icon: Icon }[] = [
  { label: "Size", icon: Ruler },
  { label: "Weight", icon: Scale },
  { label: "Coat", icon: Scissors },
  { label: "Energy", icon: Activity },
]

export default async function BreedHero({ breed }: { breed: BreedProfile }) {
  const t = await getPageCopy("shop-by-need")
  const labelled = breed.traits.length === TRAIT_SLOTS.length

  return (
    <section aria-labelledby="breed-hero-title">
      {/* A soft orange wash that fades into the white page, as on the directory. */}
      <div className="bg-gradient-to-b from-[rgb(255_123_0/0.08)] via-[rgb(255_123_0/0.05)] to-white">
        <div className="kudlz-container pt-5">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: t("shop-by-need.crumb", "Shop by Need"), href: "/shop-by-need" },
              { label: breed.name },
            ]}
          />

          <div className="grid items-center gap-8 pb-10 pt-4 md:grid-cols-[1.25fr_0.75fr] md:gap-10 md:pb-14 md:pt-6">
            <div className="order-2 motion-safe:animate-fade-up md:order-1">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--kudlz-coral)]">
                {breed.species === "dog" ? t("shop-by-need.dog-breed", "Dog breed") : t("shop-by-need.cat-breed", "Cat breed")} · {breed.name}
              </p>

              <h1
                id="breed-hero-title"
                className="kudlz-heading mt-3 text-[34px] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--breed-ink)] sm:text-[44px] lg:text-[52px]"
              >
                {breed.heroTitle}
              </h1>

              <p className="mt-4 max-w-[62ch] text-[16px] leading-7 text-[var(--kudlz-muted)] md:text-[16px]">
                {breed.heroBody}
              </p>

              <a
                href="#breed-products"
                className="group mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-[var(--kudlz-coral)] px-5 text-[14px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,123,0,0.7)] transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--breed-green)] focus-visible:ring-offset-2"
              >
                {t("shop-by-need.shop-picks", "Shop {name} picks").replace("{name}", breed.name)}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </a>
            </div>

            {/* Illustration in a soft disc, with the name plate tucked under its lower left. */}
            <div className="relative order-1 mx-auto w-full max-w-[260px] sm:max-w-[320px] md:order-2 md:max-w-[380px]">
              <div className="aspect-square rounded-full bg-[rgb(255_123_0/0.08)] p-[6%]">
                <BreedAvatar
                  breed={breed}
                  sizes="(max-width: 767px) 320px, 380px"
                  className="h-full w-full"
                />
              </div>
              <div className="absolute bottom-[4%] left-0 max-w-[70%] rounded-[16px] bg-white px-4 py-2.5 shadow-[0_10px_28px_-12px_rgba(0,2,90,0.3)]">
                <p className="text-[15px] font-bold leading-tight text-[var(--breed-ink)]">{breed.name}</p>
                {breed.tagline && (
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--kudlz-muted)]">{breed.tagline}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {breed.traits.length > 0 && (
        <div className="kudlz-container">
          <h2 className="sr-only">{t("shop-by-need.at-a-glance", "{name} at a glance").replace("{name}", breed.name)}</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {breed.traits.map((trait, i) => {
              const slot = labelled ? TRAIT_SLOTS[i] : undefined
              const TraitIcon = slot?.icon ?? Check
              return (
                <li
                  key={trait}
                  className="rounded-[20px] bg-white p-4 shadow-[0_8px_28px_-12px_rgba(0,2,90,0.18)] ring-1 ring-[rgba(0,2,90,0.04)] md:p-5"
                >
                  <TraitIcon className="h-5 w-5 text-[var(--kudlz-coral)]" aria-hidden="true" />
                  {slot && (
                    <span className="mt-4 block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--kudlz-muted)]">
                      {t(`shop-by-need.trait.${slot.label.toLowerCase()}`, slot.label)}
                    </span>
                  )}
                  <span className="mt-1 block text-[15px] font-bold leading-snug text-[var(--breed-ink)] md:text-[16px]">
                    {trait}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
