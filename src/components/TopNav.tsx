"use client"

/**
 * ============================================================
 * KUDLZ DESKTOP NAVBAR
 * ============================================================
 *
 * Two-row header matching the supplied reference: brand, delivery, wide search
 * and shopping actions above navigation, pet vision controls and Offers.
 *
 * OPEN/CLOSE BEHAVIOUR
 *
 * Hover opens (with a short delay), click and keyboard also work, and
 * Escape closes. The delay exists so a menu does not flicker open on a
 * pointer merely passing over the trigger.
 */

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useEffect, useRef, useState } from "react"
import PetThemeSwitch from "@/components/PetThemeSwitch"
import MobileSearchBar from "@/components/search/MobileSearchBar"

import { ChevronDown, Heart, ShoppingCart, User } from "@/components/icons"

import DeliveryLocation from "@/components/delivery/DeliveryLocation"

import { useCart } from "@/context/CartContext"
import { useWishlist } from "@/context/WishlistContext"
import { useBrand, usePageCopy, usePageImage } from "@/lib/useSiteContent"
/*
 * NAV_LINKS and everything that resolves it moved to lib/useNavLinks so the
 * mobile drawer can render the same entries. See the header comment there.
 */
import { useNavLinks } from "@/lib/useNavLinks"
import PetMegaMenu, { type MenuPromo } from "@/components/nav/PetMegaMenu"
import { getCoupons } from "@/lib/api"
import styles from "./TopNav.module.css"


const OPEN_DELAY_MS = 150
const CLOSE_DELAY_MS = 180

export default function TopNav() {
  const { itemCount } = useCart()
  /* Saved-items count for the header action. Reads 0 on the server and on the
     first client render, then fills in once WishlistContext has read
     localStorage — the badge appearing is a state update, not a hydration
     mismatch. */
  const { count: wishlistCount } = useWishlist()
  const {
    brandName,
    searchPlaceholder,
    deliveryLocationLabel,
    ctaLabel,
    ctaUrl,
  } = useBrand()
  const t = usePageCopy("site")
  const logo = usePageImage("site")("site.logo-navy", "/images/logo/kudlz-logo-navy.svg")
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [promo, setPromo] = useState<MenuPromo>()
  const couponRequest = useRef<ReturnType<typeof getCoupons> | null>(null)

  // Fetch once on first open; switching pets reuses the same live promotions.
  useEffect(() => {
    if (!openMenu) return
    let active = true
    couponRequest.current ??= getCoupons()
    couponRequest.current.then((coupons) => {
      if (!active) return
      const coupon = coupons[0]
      setPromo(coupon ? {
        title: coupon.code + ": " + coupon.title,
        subtitle: t("site.menu-promo-line", "Copy the code at checkout"),
        ctaLabel: t("site.menu-promo-cta", "View offers"),
        ctaLink: "/offers",
        badge: (coupon.title + " " + coupon.description).match(/\d+(?:\.\d+)?%/)?.[0],
      } : undefined)
    })
    return () => { active = false }
  }, [openMenu])


  /* Which nav item to light up. See `isActive` in the category row below. */
  const pathname = usePathname() ?? ""

  /*
   * The nav, built from NAV_LINKS in lib/useNavLinks.
   *
   * This previously read `header.navLinks` from Strapi and only fell back to
   * NAV_LINKS when the CMS was unreachable. In practice the CMS entry had
   * drifted badly from the site: it pointed Dogs and Cats at
   * `/products?category=Dogs` instead of the /dog and /cat category pages, kept
   * a stale "Learn" item, added "All Products" and "Blog", and was missing
   * Nutrition & Supplements, Services, Offers and KUDLZ Care outright —
   * pages that exist and render fine when their URL is typed directly. The nav
   * is route wiring, not editorial content, so it lives in code.
   *
   * Strapi still drives the mega-menu CONTENTS: the Dogs/Cats Page singleTypes
   * are read there, falling back to the hardcoded taxonomy menus. That part IS
   * editorial, and a CMS outage only costs the customized columns, never a
   * whole nav item.
   *
   * The resolution and pruning this used to do inline is now the hook, so
   * MobileNav renders from the identical list rather than its own copy.
   */
  const navLinks = useNavLinks()

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navRef = useRef<HTMLElement | null>(null)

  // Sticky page elements offset by --hh; 0 on phones where this nav is hidden.
  useEffect(() => {
    const el = navRef.current
    if (!el) return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--hh", el.offsetHeight + "px"))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }

  const clearOpenTimer = () => {
    if (openTimer.current) {
      clearTimeout(openTimer.current)
      openTimer.current = null
    }
  }

  const openNow = (label: string) => {
    clearCloseTimer()
    clearOpenTimer()
    setOpenMenu(label)
  }

  const openWithDelay = (label: string) => {
    clearCloseTimer()
    clearOpenTimer()
    openTimer.current = setTimeout(() => setOpenMenu(label), OPEN_DELAY_MS)
  }

  const scheduleClose = () => {
    clearCloseTimer()
    closeTimer.current = setTimeout(() => setOpenMenu(null), CLOSE_DELAY_MS)
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        navRef.current?.querySelector<HTMLAnchorElement>('a[aria-expanded="true"]')?.focus()
        setOpenMenu(null)
      }
    }
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("mousedown", onClickOutside)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("mousedown", onClickOutside)
    }
  }, [])

  useEffect(() => {
    return () => {
      clearCloseTimer()
      clearOpenTimer()
    }
  }, [])

  return (
    <nav ref={navRef} aria-label="Main navigation" className={styles.header}>
      <div className={styles.primaryBand} data-home-vision-surface>
        <div className={styles.primaryRow}>
          <Link prefetch={false} href="/" className={styles.brand} aria-label={`${brandName} home`}>
            <Image src={logo} alt="Kudlz" width={1303} height={378} priority className={styles.logo} unoptimized={logo.startsWith("http")} />
          </Link>
          <div className={styles.delivery}>
            <DeliveryLocation variant="header" idleLabel={deliveryLocationLabel} />
          </div>
          <Suspense fallback={<div className={styles.searchPlaceholder} aria-hidden="true" />}>
            <MobileSearchBar placeholder={searchPlaceholder} className={styles.search} />
          </Suspense>
          <div className={styles.actions}>
            <Link prefetch={false} href="/profile" aria-label="My account" className={styles.iconAction}><User aria-hidden="true" /></Link>
            <Link prefetch={false} href="/wishlist" aria-label={`Wishlist, ${wishlistCount} item${wishlistCount === 1 ? "" : "s"} saved`} className={styles.iconAction}>
              <Heart aria-hidden="true" />
              {wishlistCount > 0 && <span className={styles.wishlistCount}>{wishlistCount > 99 ? "99+" : wishlistCount}</span>}
            </Link>
            <Link prefetch={false} href="/cart" aria-label={`Cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`} className={styles.cart}>
              <ShoppingCart aria-hidden="true" /><span>{itemCount > 99 ? "99+" : itemCount}</span>
            </Link>
          </div>
        </div>
      </div>
      <div className={styles.categoryBand} data-home-vision-surface>
        <div className={styles.categoryRow}>
          {navLinks.filter((item) => item.href !== "/offers").map((item) => {
            const hasMenu = !!item.menu
            const isOpen = openMenu === item.label
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <div key={item.label} className={styles.navItem} onMouseEnter={() => hasMenu && openWithDelay(item.label)} onMouseLeave={() => hasMenu && scheduleClose()}>
                <Link prefetch={false} href={item.href} onClick={() => setOpenMenu(null)} onFocus={() => hasMenu && openNow(item.label)} aria-expanded={hasMenu ? isOpen : undefined} aria-controls={hasMenu && isOpen ? "pet-menu-" + item.pet : undefined}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowDown" || !hasMenu) return
                    event.preventDefault()
                    openNow(item.label)
                    requestAnimationFrame(() => document.getElementById("pet-menu-" + item.pet)?.querySelector<HTMLAnchorElement>("a")?.focus())
                  }} aria-haspopup={hasMenu ? "true" : undefined} aria-current={isActive ? "page" : undefined} className={`${styles.navLink} ${isOpen ? styles.open : ""} ${isActive ? styles.active : ""}`}>
                  {item.label}{hasMenu && <ChevronDown aria-hidden="true" className={isOpen ? styles.rotated : undefined} />}
                </Link>
                {hasMenu && isOpen && item.pet && (
                  <div className={styles.megaMenu} onMouseEnter={() => openNow(item.label)} onMouseLeave={scheduleClose}>
                    <PetMegaMenu item={item} promo={item.showPromo ? promo : undefined} onNavigate={() => setOpenMenu(null)} />
                  </div>
                )}
              </div>
            )
          })}
          <PetThemeSwitch variant="segmented" className={styles.vision} />
          {/* Strapi: Header > CTA label / CTA URL; else the Offers nav link's name */}
          <Link prefetch={false} href={ctaUrl || "/offers"} className={styles.offers} aria-current={pathname.startsWith(ctaUrl || "/offers") ? "page" : undefined}>
            {ctaLabel || navLinks.find((item) => item.href === "/offers")?.label || "Offers"}
          </Link>
        </div>
      </div>
    </nav>
  )
}
