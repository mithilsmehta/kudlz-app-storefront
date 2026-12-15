"use client"

import { usePageCopy, usePageImage } from "@/lib/useSiteContent"
import Image from "next/image"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import ProductImage from "@/components/ProductImage"
import { usePetSpecies } from "@/lib/petSpecies"
// import ProductCertificate from "@/components/product/ProductCertificate" — badge hidden for now
import styles from "./ProductDetail.module.css"

type View = { kind: "photo" | "pet" | "orange" | "navy"; src: string; label: string }

export default function ProductGallery({ images, title, pet, discount }: {
  images: string[]
  title: string
  pet: "dog" | "cat"
  discount?: number | null
}) {
  const t = usePageCopy("shop")
  const img = usePageImage("shop")
  // A customer with only a dog (or only a cat) is never shown the other species' artwork.
  const only = usePetSpecies()
  const art = only ? (only === "cats" ? "cat" : "dog") : pet
  const [index, setIndex] = useState(0)
  const swipe = useRef<number | null>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const imageKey = images.join("\n")
  useEffect(() => setIndex(0), [imageKey])
  const views: View[] = images.map((src, i) => ({ kind: "photo", src, label: t("shop.product.photo-n", "Product photo {n}").replace("{n}", String(i + 1)) }))
  if (images[0]) views.push(
    { kind: "pet", src: images[0], label: t("shop.product.view-pet", "With a pet illustration") },
    { kind: "orange", src: images[0], label: t("shop.product.view-orange", "Product on orange") },
    { kind: "navy", src: images[0], label: t("shop.product.view-navy", "Product on navy") },
  )
  const view = views[index] ?? views[0]
  const select = (next: number) => setIndex((next + views.length) % views.length)
  const keyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || !views.length) return
    event.preventDefault()
    const next = event.key === "Home" ? 0 : event.key === "End" ? views.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + views.length) % views.length
    setIndex(next)
    thumbs.current?.querySelector<HTMLButtonElement>('[data-photo-index="' + next + '"]')?.focus()
  }

  return (
    <div className={styles.gallery} data-true-colour>
      <div className={styles.stage} data-view={view?.kind || "photo"}
        onPointerDown={(event) => { if (event.pointerType === "touch") swipe.current = event.clientX }}
        onPointerCancel={() => { swipe.current = null }}
        onPointerUp={(event) => {
          if (swipe.current !== null && views.length && Math.abs(event.clientX - swipe.current) > 40) select(index + (event.clientX < swipe.current ? 1 : -1))
          swipe.current = null
        }}>
        {view?.kind === "pet" && <Image src={art === "cat" ? img("shop.product.gallery-cat", "/images/pets/cat-sit.webp") : img("shop.product.gallery-dog", "/images/pets/dog-sit.webp")} alt="" width={380} height={620} className={styles.galleryPet} />}
        <div key={index} className={styles.artwork}>
          <ProductImage src={view?.src} alt={title} sizes="(max-width: 900px) 80vw, 600px" priority={index === 0} />
        </div>
        {!!discount && discount > 0 && <span className={styles.discount}>{discount}% off</span>}
        {/* "100% genuine" badge, hidden for now.
        <ProductCertificate productName={title} className={styles.certificate} />
        */}
      </div>
      {views.length > 0 && <div ref={thumbs} className={styles.thumbs} role="group" aria-label={t("shop.product.photos", "Product photos")} onKeyDown={keyboard}>
        {views.map((item, i) => <button key={item.kind + i} type="button" data-photo-index={i} data-view={item.kind} aria-label={item.label} aria-pressed={index === i} onClick={() => setIndex(i)}>
          {item.kind === "pet" && <Image src={art === "cat" ? img("shop.product.thumb-cat", "/images/pets/cat-head.webp") : img("shop.product.thumb-dog", "/images/pets/dog-head.webp")} alt="" width={40} height={40} className={styles.thumbPet} />}
          <span className={styles.thumbProduct}><ProductImage src={item.src} alt="" sizes="110px" /></span>
        </button>)}
      </div>}
      <p className="sr-only" role="status">{view?.label ?? t("shop.product.no-photo", "No product photo available")}</p>
    </div>
  )
}
