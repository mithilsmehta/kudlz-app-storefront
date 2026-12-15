"use client"

/**
 * ============================================================
 * KUDLZ MOBILE NAV — the phone's copy of the navbar
 * ============================================================
 *
 * WHY THIS EXISTS
 *
 * TopNav is `hidden md:block`. Below 768px it does not render at all, and
 * nothing replaced it: the TabBar along the bottom offers Home, Products, Cart
 * and Profile, none of which is a category. So on a phone there was no route to
 * Dogs, Cats, Shop by Need, Shop by Brand, Offers or KUDLZ Care — six pages
 * a desktop visitor reaches from a single row of links, and a phone visitor
 * could only reach by typing the URL.
 *
 * WHAT IT DRAWS
 *
 * The same six entries, from the same `useNavLinks()` the navbar uses. That
 * shared source is deliberate and is the reason lib/useNavLinks exists: a menu
 * retyped here would drift from the navbar the first time somebody edits one of
 * them, and the drift would be invisible until a customer could not find a
 * page. Dogs and Cats carry their mega menus, so they get a panel of their
 * own here (components/nav/MobilePetMenu) rather than being dropped — the
 * phone gets the whole menu, laid out for a thumb, not an abridged version.
 *
 * A DRAWER, NOT A DROPDOWN
 *
 * Six entries whose two largest each expand to four or five columns of ten
 * items is far more than fits in a panel hanging off a header. A drawer gets
 * the full height of the screen to scroll in, and it is the pattern the
 * category pages' own filter panels already use on a phone, so it is not a new
 * idea for someone using the site.
 *
 * The pet menus slide in OVER the list instead of expanding inside it. As
 * accordions, an open Dogs pushed Cats several screens down and the drawer
 * stopped reading as a list of six things; as a panel, the list stays whole
 * and "Menu" at the top of the panel is always one tap back to it.
 *
 * `md:hidden`, matching TopNav's `md:block` exactly: at 768 and above the real
 * navbar is back and this must not be a second way to do the same thing.
 */

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"

import { ChevronRight, Menu, X } from "@/components/icons"
import MobilePetMenu from "@/components/nav/MobilePetMenu"
import { useNavLinks } from "@/lib/useNavLinks"
import { useBrand } from "@/lib/useSiteContent"
import { useFocusTrap } from "@/lib/useFocusTrap"

/**
 * The active row's accent: a short orange bar on the left edge, so the current
 * page reads at a glance rather than only through a tint. Needs `relative`
 * on the row it is added to.
 */
const ACTIVE_BAR =
  "before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-r-full before:bg-[var(--kudlz-coral)] before:content-['']"

export default function MobileNav() {
  const navLinks = useNavLinks()
  const { brandName } = useBrand()
  const pathname = usePathname() ?? ""

  const [open, setOpen] = useState(false)
  /* Which pet's panel has slid in over the list — see components/nav/MobilePetMenu. */
  const [drill, setDrill] = useState<string | null>(null)

  const panelId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  useFocusTrap(panelRef, open)

  /*
   * Close on navigation.
   *
   * Every link in here is a `next/link`, which swaps the page underneath
   * without unmounting this component — so without this the drawer would still
   * be sitting open over the page it just took you to.
   */
  useEffect(() => {
    setOpen(false)
    setDrill(null)
  }, [pathname])

  /* Escape closes, and puts focus back where it came from. */
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      triggerRef.current?.focus()
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open])

  /*
   * Hold the page still while the drawer is over it.
   *
   * Without this, scrolling to the bottom of the drawer's own list carries on
   * into the page behind it, and closing the drawer leaves the customer
   * somewhere they never chose to be. The previous value is restored rather
   * than blanked, so this cannot clobber an `overflow` set by anything else.
   */
  useEffect(() => {
    if (!open) return

    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"

    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  /* Move focus into the panel so the drawer is usable from the keyboard. */
  useEffect(() => {
    if (open) panelRef.current?.focus()
  }, [open])

  /*
   * A nav entry is "current" for its own page and everything beneath it, so
   * /shop-by-need/labrador still lights up Shop by Need. `/` would match every
   * route under a prefix test, so it is compared exactly.
   */
  const drillItem = navLinks.find((item) => item.label === drill && item.menu?.length && item.pet)

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      {/* ======================================================
          TRIGGER
         ====================================================== */}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls={panelId}
        className="
          flex
          h-11
          w-9
          sm:w-11
          shrink-0
          items-center
          justify-center

          text-kudlz-primary
        "
      >
        <Menu className="h-[19px] w-[19px]" aria-hidden="true" />
      </button>

      {/* ======================================================
          DRAWER
         ======================================================

         Rendered only while open. A permanently mounted panel
         translated off-screen would keep its links in the tab
         order and in the accessibility tree, so a screen reader
         on the home page would read the whole menu out before
         reaching the page.
        */}

      {open && (
        <div className="fixed inset-0 z-[60] md:hidden">
          {/* Backdrop. Its own element so a tap anywhere off the
              panel closes, without the panel needing to stop
              clicks from bubbling. */}
          <div
            onClick={() => setOpen(false)}
            aria-hidden="true"
            className="absolute inset-0 bg-[rgba(0,2,90,0.45)]"
          />

          <div
            id={panelId}
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="
              absolute
              left-0
              top-0

              flex
              h-full
              w-[86vw]
              max-w-[340px]
              flex-col

              bg-kudlz-bg

              shadow-[0_0_48px_rgba(0,2,90,0.28)]

              outline-none
            "
          >
            {/* ==================================================
                PANEL HEADER
               ================================================== */}

            <div className="flex items-center justify-between gap-3 border-b border-[#f2f3f8] px-4 py-3.5">
              <Link prefetch={false} href="/" aria-label={`${brandName} home`} className="inline-flex items-center">
                <Image
                  src="/images/logo/kudlz-logo-navy.svg"
                  alt="Kudlz"
                  width={1303}
                  height={378}
                  className="h-[45px] w-auto"
                />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  triggerRef.current?.focus()
                }}
                aria-label="Close menu"
                className="
                  flex
                  h-9
                  w-9
                  shrink-0
                  items-center
                  justify-center

                  rounded-full

                  text-[#6e6fa1]

                  transition-colors

                  hover:bg-[#f2f3f8]
                  hover:text-kudlz-primary
                "
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>

            {/* ==================================================
                THE SIX ENTRIES

                `overscroll-contain` so reaching the end of this
                list does not start scrolling the page behind the
                drawer on iOS, which ignores the body lock for
                touch momentum already in flight.
               ================================================== */}

            <nav
              aria-label="Main"
              className="flex-1 overflow-y-auto overscroll-contain px-2 py-2"
            >
              {navLinks.map((item) => {
                const columns = item.menu ?? []
                const hasMenu = columns.length > 0
                const active = isActive(item.href)

                /* No mega menu — a plain row that navigates.
                   Shop by Need, Shop by Brand, Offers, KUDLZ Care. */
                if (!hasMenu) {
                  return (
                    <Link
                      prefetch={false}
                      key={item.label}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`
                        relative
                        flex
                        min-h-[48px]
                        items-center

                        rounded-[12px]

                        px-3

                        text-[16px]

                        transition-colors

                        ${active ? `bg-[#f2f3f8] font-bold text-[#6a6b9e] ${ACTIVE_BAR}` : "font-semibold text-kudlz-primary hover:bg-[#f2f3f8]"}
                      `}
                    >
                      {item.label}
                    </Link>
                  )
                }

                /* Dogs and Cats: the row navigates to the pet page,
                   and a separate button slides in its panel. Two
                   targets rather than one, because a single row
                   that both navigates AND opens can only do one
                   of them on a tap, and whichever is chosen is
                   wrong for half the people tapping it. */
                return (
                  <div key={item.label}>
                    <div
                      className={`
                        relative
                        flex
                        items-stretch

                        rounded-[12px]

                        ${active ? "bg-[#f2f3f8]" : "hover:bg-[#f2f3f8]"}
                        ${active ? ACTIVE_BAR : ""}
                      `}
                    >
                      <Link
                        prefetch={false}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`
                          flex
                          min-h-[48px]
                          flex-1
                          items-center

                          px-3

                          text-[16px]

                          ${active ? "font-bold text-[#6a6b9e]" : "font-semibold text-kudlz-primary"}
                        `}
                      >
                        {item.label}
                      </Link>

                      <button
                        type="button"
                        onClick={() => setDrill(item.label)}
                        aria-label={`Open the ${item.label} menu`}
                        className="
                          flex
                          w-12
                          shrink-0
                          items-center
                          justify-center

                          rounded-r-[12px]

                          text-[#6e6fa1]
                        "
                      >
                        <ChevronRight className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </nav>

            {drillItem && <MobilePetMenu key={drillItem.label} item={drillItem} onBack={() => setDrill(null)} />}
          </div>
        </div>
      )}
    </>
  )
}
