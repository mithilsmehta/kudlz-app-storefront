"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { ArrowRight, ChevronDown, ChevronLeft } from "@/components/icons"
import { DEPARTMENT_THEME } from "@/components/pet-department/theme"
import { categoryColumnHref, megaMenuHref, type NavItem } from "@/lib/useNavLinks"

import { usePetMenu } from "./usePetMenu"
import { usePageCopy } from "@/lib/useSiteContent"

/**
 * The Dogs / Cats menu on a phone: a panel that slides in over the drawer
 * rather than an accordion inside it.
 *
 * Built for a thumb, not shrunk from the desktop menu. The ways in a phone
 * shopper uses most come first and are big targets — the store itself, then
 * life stage as three large buttons, then breeds as a swipeable row of
 * portraits. Categories follow as accordions, several of which can be open at
 * once, with their items as wrapping chips instead of a forty-line list.
 * Brands and the lead collection close the panel.
 *
 * Same data as the desktop mega menu (usePetMenu), so the two never offer
 * different things.
 */
export default function MobilePetMenu({ item, onBack }: { item: NavItem; onBack: () => void }) {
  const menu = usePetMenu(item)
  const feature = menu.feature
  const t = usePageCopy("site")
  const panelRef = useRef<HTMLDivElement>(null)

  /* The first category starts open, so the panel never opens onto a wall of closed rows. */
  const [open, setOpen] = useState<Set<string>>(() => new Set(menu.categories.slice(0, 1).map((c) => c.slug)))

  useEffect(() => {
    panelRef.current?.focus()
  }, [])

  const toggle = (slug: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="region"
      aria-label={`${menu.label} menu`}
      style={DEPARTMENT_THEME[menu.pet]}
      className="absolute inset-0 z-10 flex animate-panel-in flex-col bg-kudlz-bg outline-none"
    >
      {/* =================== HEADER =================== */}
      <div className="flex items-center gap-2 border-b border-[#f2f3f8] px-2 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] items-center gap-1 rounded-full px-2.5 text-[14.5px] font-bold text-[#606298] hover:bg-[#f2f3f8]"
        >
          <ChevronLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          Menu
        </button>
        <p className="dept-display ml-1 text-[18px]">{menu.label}</p>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4">
        {/* =================== THE STORE =================== */}
        <Link prefetch={false} href={menu.href} className="relative block overflow-hidden rounded-[22px] bg-[var(--dept-ground)] p-5 pr-[42%]">
          <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dept-accent)]">
            The {menu.label.toLowerCase().replace(/s$/, "")} store
          </span>
          <span className="dept-display mt-1 block text-[21px] leading-tight">Shop all {menu.label.toLowerCase()}</span>
          <span className="mt-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--dept-ink)] text-white">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="absolute -bottom-1 right-2 top-3 w-[40%]">
            <Image
              src={menu.heroImage}
              alt=""
              fill
              sizes="140px"
              unoptimized={menu.heroImage.startsWith("http")}
              className="object-contain object-bottom"
            />
          </span>
        </Link>

        {/* =================== LIFE STAGE =================== */}
        <p className="mb-2 mt-6 text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#8a8bb3]">{t("site.menu-by-life-stage", "By life stage")}</p>
        <ul className="grid grid-cols-3 gap-2">
          {menu.stages.map((stage) => (
            <li key={stage.id}>
              <Link prefetch={false}
                href={stage.href}
                className="flex min-h-[64px] flex-col justify-center rounded-[16px] border border-[var(--dept-line)] bg-white px-3 py-2 active:bg-[var(--dept-soft)]"
              >
                <span className="text-[15px] font-bold text-[var(--kudlz-heading)]">{stage.label}</span>
                <span className="text-[12px] leading-tight text-[#8a8bb3]">{stage.ageRange}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* =================== BREEDS =================== */}
        {menu.breeds.length > 0 && (
          <>
            <div className="mb-2 mt-6 flex items-baseline justify-between">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#8a8bb3]">{t("site.menu-shop-by-breed", "Shop by breed")}</p>
              <Link prefetch={false} href="/shop-by-need" className="text-[13px] font-bold text-[var(--dept-accent)]">
                {t("site.menu-all-breeds", "All breeds")}
              </Link>
            </div>
            <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
              {menu.breeds.map((breed) => (
                <li key={breed.name} className="shrink-0 snap-start">
                  <Link prefetch={false} href={breed.href} className="flex w-[72px] flex-col items-center gap-1.5 text-center">
                    <span className="relative h-[72px] w-[64px] overflow-hidden rounded-t-full rounded-b-[16px] bg-[var(--dept-ground)] p-1">
                      {breed.imageUrl && (
                        <span className="relative block h-full w-full overflow-hidden rounded-t-full rounded-b-[12px]">
                          <Image
                            src={breed.imageUrl}
                            alt=""
                            fill
                            sizes="64px"
                            unoptimized={breed.imageUrl.startsWith("http")}
                            className="object-cover"
                          />
                        </span>
                      )}
                    </span>
                    <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-[#4a4c8a]">{breed.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* =================== CATEGORIES =================== */}
        <p className="mb-1 mt-6 text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#8a8bb3]">{t("site.menu-shop-by-category", "Shop by category")}</p>
        <div className="divide-y divide-[#f2f3f8] border-y border-[#f2f3f8]">
          {menu.categories.map((column) => {
            const expanded = open.has(column.slug)
            return (
              <div key={column.slug}>
                <button
                  type="button"
                  onClick={() => toggle(column.slug)}
                  aria-expanded={expanded}
                  className="flex min-h-[52px] w-full items-center justify-between text-left"
                >
                  <span className="dept-display text-[16.5px]">{column.category}</span>
                  <ChevronDown
                    className={`h-[18px] w-[18px] shrink-0 text-[#9d9ec0] transition-transform ${expanded ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                {expanded && (
                  <div className="pb-4">
                    <ul className="flex flex-wrap gap-2">
                      {column.items.map((entry) => (
                        <li key={entry.slug}>
                          <Link prefetch={false}
                            href={megaMenuHref(item.pet, column, entry)}
                            className="inline-flex min-h-[38px] items-center rounded-full bg-[var(--dept-soft)] px-3.5 text-[14px] font-semibold text-[#3d3f82] shadow-[inset_0_0_0_1px_var(--dept-line)] active:bg-[var(--dept-ground)]"
                          >
                            {entry.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link prefetch={false} href={categoryColumnHref(column, item.pet)} className="mt-3 inline-flex min-h-[36px] items-center gap-1 text-[14px] font-bold text-[var(--dept-accent)]">
                      {t("site.menu-view-all", "View all {category}").replace("{category}", column.category.toLowerCase())}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* =================== BRANDS =================== */}
        {menu.brands.length > 0 && (
          <>
            <p className="mb-2 mt-6 text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#8a8bb3]">{t("site.menu-popular-brands", "Popular brands")}</p>
            <ul className="flex flex-wrap gap-2">
              {menu.brands.map((brand) => (
                <li key={brand.label}>
                  <Link prefetch={false}
                    href={brand.href}
                    className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--dept-line)] px-3 text-[13.5px] font-semibold text-[#4a4c8a]"
                  >
                    {brand.label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* =================== LEAD COLLECTION =================== */}
        {feature && (
          <Link prefetch={false}
            href={feature.link || menu.href}
            className="mt-6 grid grid-cols-[1fr_96px] items-center gap-3 overflow-hidden rounded-[22px] bg-[var(--dept-deep)] p-4"
          >
            <span>
              {(feature.badge || feature.eyebrow) && (
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dept-deep-ink)] opacity-80">
                  {feature.badge || feature.eyebrow}
                </span>
              )}
              <span className="dept-display mt-1 block text-[17px] leading-tight !text-[var(--dept-deep-ink)]">{feature.title}</span>
            </span>
            {feature.imageUrl && (
              <span className="relative h-[96px] w-[96px] overflow-hidden rounded-t-full rounded-b-[16px] bg-[var(--dept-ground)]">
                <Image
                  src={feature.imageUrl}
                  alt=""
                  fill
                  sizes="96px"
                  unoptimized={feature.imageUrl.startsWith("http")}
                  className="object-cover"
                />
              </span>
            )}
          </Link>
        )}
      </div>
    </div>
  )
}
