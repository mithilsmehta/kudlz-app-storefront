"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import ProductImage from "@/components/ProductImage"
import ProductCertificate from "@/components/product/ProductCertificate"
import styles from "./ProductDetail.module.css"

type View = { kind: "photo" | "pet" | "orange" | "navy"; src: string; label: string }

export default function ProductGallery({ images, title, pet, discount }: {
  images: string[]
  title: string
  pet: "dog" | "cat"
  discount?: number | null
}) {
  const [index, setIndex] = useState(0)
  const swipe = useRef<number | null>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const imageKey = images.join("\n")
  useEffect(() => setIndex(0), [imageKey])
  const views: View[] = images.map((src, i) => ({ kind: "photo", src, label: "Product photo " + (i + 1) }))
  if (images[0]) views.push(
    { kind: "pet", src: images[0], label: "With a pet illustration" },
    { kind: "orange", src: images[0], label: "Product on orange" },
    { kind: "navy", src: images[0], label: "Product on navy" },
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
        <span className={styles.disc} aria-hidden="true" />
        {view?.kind === "pet" && <Image src={pet === "cat" ? "/images/pets/cat-sit.webp" : "/images/pets/dog-sit.webp"} alt="" width={380} height={620} className={styles.galleryPet} />}
        <div key={index} className={styles.artwork}>
          <ProductImage src={view?.src} alt={title} sizes="(max-width: 900px) 80vw, 600px" priority={index === 0} />
        </div>
        {!!discount && discount > 0 && <span className={styles.discount}>{discount}% off</span>}
        <ProductCertificate productName={title} className={styles.certificate} />
      </div>
      {views.length > 0 && <div ref={thumbs} className={styles.thumbs} role="group" aria-label="Product photos" onKeyDown={keyboard}>
        {views.map((item, i) => <button key={item.kind + i} type="button" data-photo-index={i} data-view={item.kind} aria-label={item.label} aria-pressed={index === i} onClick={() => setIndex(i)}>
          {item.kind === "pet" && <Image src={pet === "cat" ? "/images/pets/cat-head.webp" : "/images/pets/dog-head.webp"} alt="" width={40} height={40} className={styles.thumbPet} />}
          <span className={styles.thumbProduct}><ProductImage src={item.src} alt="" sizes="110px" /></span>
        </button>)}
      </div>}
      <p className="sr-only" role="status">{view?.label ?? "No product photo available"}</p>
    </div>
  )
}
