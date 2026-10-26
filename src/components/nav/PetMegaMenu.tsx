"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef } from "react"
import { ArrowRight, Percent } from "@/components/icons"
import { categoryColumnHref, megaMenuHref, type NavItem } from "@/lib/useNavLinks"
import { usePetMenu } from "./usePetMenu"
import styles from "./PetMegaMenu.module.css"

export interface MenuPromo {
  title: string
  subtitle: string
  ctaLabel: string
  ctaLink: string
  badge?: string
}

/** Reference layout, powered by the existing shared live-menu data. */
export default function PetMegaMenu({ item, promo, onNavigate }: {
  item: NavItem
  promo?: MenuPromo
  onNavigate: () => void
}) {
  const menu = usePetMenu(item)
  const singular = menu.pet === "dogs" ? "dog" : "cat"
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const element = menuRef.current
      if (element) element.style.setProperty("--menu-top", Math.max(0, element.getBoundingClientRect().top) + "px")
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener("resize", schedule)
    window.addEventListener("scroll", schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("scroll", schedule)
    }
  }, [])

  return (
    <div ref={menuRef} id={"pet-menu-" + menu.pet} role="region" aria-label={menu.label + " menu"} className={styles.menu}>
      <div className={styles.left}>
        <Link href={menu.href} onClick={onNavigate} className={styles.store}>
          <p className={styles.eyebrow}>The {singular} store</p>
          <h3>Everything for {menu.label.toLowerCase()}</h3>
          <span className={styles.link}>Shop all <ArrowRight aria-hidden="true" /></span>
          <Image src={menu.pet === "dogs" ? "/images/pets/dog-happy.webp" : "/images/pets/cat-grin.webp"} alt="" width={300} height={500} sizes="150px" className={styles.storeArt} />
        </Link>
        <h3 className={styles.label}>By life stage</h3>
        <ul className={styles.stages}>
          {menu.stages.map((stage) => (
            <li key={stage.id}><Link href={stage.href} onClick={onNavigate}><span><b>{stage.label}</b><small>{stage.ageRange}</small></span><ArrowRight aria-hidden="true" /></Link></li>
          ))}
        </ul>
        {menu.brands.length > 0 && <>
          <h3 className={styles.label}>Popular brands</h3>
          <ul className={styles.brands}>{menu.brands.slice(0, 8).map((brand) => <li key={brand.label}><Link href={brand.href} onClick={onNavigate}>{brand.label}</Link></li>)}</ul>
        </>}
      </div>

      <div className={styles.middle}>
        <h3 className={styles.label}>Shop by category</h3>
        <div className={styles.categories}>
          {menu.categories.map((column) => (
            <section key={column.slug} className={styles.category} aria-label={column.category}>
              <h3><Link href={categoryColumnHref(column, item.pet)} onClick={onNavigate}>{column.category}</Link></h3>
              <ul>{column.items.map((entry) => (
                <li key={entry.slug}><Link href={megaMenuHref(item.pet, column, entry)} onClick={onNavigate}>{entry.name}{entry.badge && <span className={styles.badge}>{entry.badge}</span>}</Link></li>
              ))}</ul>
            </section>
          ))}
        </div>
        {menu.breeds.length > 0 && (
          <section className={styles.breedSection} aria-label="Shop by breed">
            <div className={styles.breedHeading}><h3 className={styles.label}>Shop by breed</h3><Link href={"/shop-by-need#" + menu.pet} onClick={onNavigate}>All breeds</Link></div>
            <ul className={styles.breeds}>
              {menu.breeds.slice(0, 8).map((breed) => (
                <li key={breed.name}>
                  <Link href={breed.href} onClick={onNavigate} className={styles.breed}>
                    <span className={styles.breedImage}>{breed.imageUrl && <Image src={breed.imageUrl} alt="" fill sizes="72px" unoptimized={breed.imageUrl.startsWith("http")} />}</span>
                    <span className={styles.breedName}>{breed.name.replace(" Retriever", "\nRetriever").replace("German ", "German\n")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className={styles.right}>
        <Link href={menu.feature.link || menu.href} onClick={onNavigate} className={styles.season}>
          {menu.feature.imageUrl && <span className={styles.seasonImage}><Image src={menu.feature.imageUrl} alt="" fill sizes="300px" unoptimized={menu.feature.imageUrl.startsWith("http")} /></span>}
          <div className={styles.seasonCopy}>
            <small>{menu.feature.badge || menu.feature.eyebrow || "Seasonal"}</small>
            <h3>{menu.feature.title}</h3>
            <span className={styles.link}>Explore <ArrowRight aria-hidden="true" /></span>
          </div>
        </Link>
        {promo && (
          <Link href={promo.ctaLink} onClick={onNavigate} className={styles.offer}>
            <span className={styles.offerBadge}>{promo.badge || <Percent size={22} aria-hidden="true" />}</span>
            <span><b>{promo.title}</b><small>{promo.subtitle}</small></span>
          </Link>
        )}
      </div>
    </div>
  )
}
