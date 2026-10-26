"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ArrowRight, Check, Copy, Moon, RefreshCw, Sparkles, Sun, Sunrise, Sunset } from "lucide-react"
import { getCustomerOrders, type Product } from "@/lib/api"
import { getCategory, getPetTypes } from "@/lib/productFacets"
import type { HomeGuide } from "@/lib/homeChaptersTypes"
import { useActivePet } from "@/context/ActivePetContext"
import { useAuth } from "@/context/AuthContext"
import ProductCard from "@/components/ProductCard"
import QuickViewModal from "@/components/products/QuickViewModal"
import ProductImage from "@/components/ProductImage"
import ReferenceAnimation from "./ReferenceAnimation"
import ReferenceRail from "./ReferenceRail"
const styles = {
  "chapter": "chapter",
  "timeline": "dayline",
  "morning": "zip-morning",
  "lunch": "zip-lunch",
  "sunset": "zip-sunset",
  "heading": "h-lg",
  "lede": "lede",
  "eyebrow": "zip-eyebrow",
  "steps": "day-steps",
  "mark": "mark",
  "breakfastRow": "bowl-row",
  "breakfastHead": "morning-head",
  "bowl": "bowl-slot bowl-film",
  "usual": "usual sq",
  "rowHead": "row-head",
  "small": "muted zip-small",
  "orderRow": "order-row",
  "orderImage": "zip-order-image",
  "subscription": "sub-note sq",
  "railBlock": "rail-block",
  "productRail": "rail",
  "next": "next-stop",
  "learnGrid": "learn-grid",
  "guides": "guides",
  "guide": "guide sq",
  "guideImage": "guide-img",
  "careLinks": "care-svc sq",
  "bento": "bento",
  "wall": "nwall",
  "wallCopy": "nw-copy",
  "navyButton": "btn navy",
  "whiteButton": "btn white",
  "results": "zip-status"
}

const STOPS = [
  { id: "morning", time: "7:30 am", title: "Breakfast", note: "Their food, and a fresh start to the day.", Icon: Sunrise },
  { id: "lunch", time: "1:00 pm", title: "Lunch", note: "A light midday meal, and a little help.", Icon: Sun },
  { id: "sunset", time: "6:15 pm", title: "Evening walk", note: "Golden hour and pets doing nothing at all.", Icon: Sunset },
  { id: "dusk", time: "8:00 pm", title: "Celebrate", note: "Festive outfits and treats for the guests.", Icon: Sparkles },
  { id: "night", time: "10:30 pm", title: "Give back", note: "Kudlz Karma, for people who keep caring.", Icon: Moon },
]

function Mark({ index }: { index: number }) {
  const { Icon, title, time } = STOPS[index]
  return <span className="mark in"><Icon className="ico" aria-hidden="true" /><span className="t">{time}</span><span className="p">{title}</span><span className="step">Stop {index + 1} of 5</span></span>
}

function NextStop({ index }: { index: number }) {
  return <a href={`#${STOPS[index].id}`} className={styles.next}><span className="ns-l">Next stop</span><span className="ns-t">{STOPS[index].time}</span><b>{STOPS[index].title}</b><ArrowRight className="ico" aria-hidden="true" /></a>
}

// 06, 08 and 09 are cropped headless at the source, so they stay out of the rotation.
const NW_PHOTOS = [1, 2, 3, 4, 5, 7, 10, 11, 12].map(n => `community-${String(n).padStart(2, "0")}`)
const NW_PER_TILE = NW_PHOTOS.length / 3

function NothingWall() {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(false)
  const [frame, setFrame] = useState(0)
  const [paused, setPaused] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const wall = ref.current
    if (!wall) return
    let visible = false
    let timer: ReturnType<typeof setInterval> | undefined
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => {
      clearInterval(timer)
      timer = undefined
      if (visible && !document.hidden && !motion.matches && !paused) {
        timer = setInterval(() => setFrame(current => (current + 1) % NW_PER_TILE), 3500)
      }
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update() })
    observer.observe(wall)
    document.addEventListener("visibilitychange", update)
    motion.addEventListener("change", update)
    return () => { clearInterval(timer); observer.disconnect(); document.removeEventListener("visibilitychange", update); motion.removeEventListener("change", update) }
  }, [paused])
  return <div ref={ref} className={styles.wall}>
    <div className={styles.wallCopy}><h3 className={styles.heading}>My pet, hard at work doing nothing.</h3><p className={styles.lede}>A little appreciation for pets who take doing nothing very seriously. Tag yours #KUDLZnothing.</p><button type="button" className={styles.navyButton} onClick={async () => { try { await navigator.clipboard.writeText("#KUDLZnothing"); setCopied(true); setError(false) } catch { setError(true) } }}>{copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}{copied ? "Hashtag copied" : "Share yours"}</button><p role="status" className={styles.results}>{error ? "Use #KUDLZnothing when you share your pet's photo." : copied ? "Ready to paste into your next pet photo post." : ""}</p></div>
    <div className="nw-gallery" role="group" aria-label="Dogs and cats enjoying quiet moments">
      <div className="nw-tiles">{[0, 1, 2].map(tile => <div className="nw-tile" key={tile}>
        {NW_PHOTOS.filter((_, i) => i % 3 === tile).map((photo, index) => <span key={photo} className={index === frame ? "nw-photo is-active" : "nw-photo"}>
          {/* Blurred fill behind the whole photo, so any aspect ratio fills the tile without cropping. */}
          <Image src={`/images/photos/${photo}.webp`} alt="" fill sizes="(max-width: 900px) 30vw, 20vw" className="nw-fill" />
          <Image src={`/images/photos/${photo}.webp`} alt="" fill sizes="(max-width: 900px) 30vw, 20vw" className="nw-img" />
        </span>)}
      </div>)}</div>
      <button type="button" className="nw-toggle" onClick={() => setPaused(current => !current)} aria-pressed={paused}>{paused ? "Resume slideshow" : "Pause slideshow"}</button>
    </div>
  </div>
}

export default function DaytimeChapters({ products, guides }: { products: Product[]; guides: HomeGuide[] }) {
  const { activePet, petView } = useActivePet()
  const { user } = useAuth()
  const pet = petView ?? (activePet?.type === "cat" ? "cats" : "dogs")
  const species = pet === "cats" ? "cat" : "dog"
  const name = activePet && activePet.type === species ? activePet.name.trim() : ""
  const label = name || `your ${species}`
  const [quickView, setQuickView] = useState<Product | null>(null)
  const [ordered, setOrdered] = useState<string[]>([])
  const [ordersLoaded, setOrdersLoaded] = useState(false)
  useEffect(() => {
    let live = true
    setOrdered([])
    setOrdersLoaded(false)
    if (!user) return
    void getCustomerOrders().then(orders => {
      if (!live) return
      setOrdered([...new Set(orders.flatMap(order => order.items?.map(item => item.product_id).filter((id): id is string => Boolean(id)) ?? []))])
      setOrdersLoaded(true)
    })
    return () => { live = false }
  }, [user])
  const food = products.filter(product => getPetTypes(product).includes(pet) && (getCategory(product) === "food" || /\b(food|kibble)\b/i.test((product.categories ?? []).map(c => c.name).join(" "))))
  const wet = food.filter(product => /wet|gravy|pouch|canned|tuna|mackerel/i.test([product.title, ...(product.categories ?? []).map(c => c.name)].join(" ")))
  const previous = ordered.map(id => food.find(product => product.id === id)).filter((product): product is Product => Boolean(product)).slice(0, 3)
  const breakfast = previous.length ? previous : food.slice(0, 3)
  const reading = guides.filter(guide => !guide.species || guide.species === species).slice(0, 3)
  const rail = (items: Product[], title: string, href: string, linkLabel = "Shop all") => items.length > 0 && <div className={styles.railBlock}><div className={styles.rowHead}><h3 className="h-md">{title}</h3><Link href={href} className="link">{linkLabel}<ArrowRight size={17} aria-hidden="true" /></Link></div><ReferenceRail>{items.slice(0, 24).map(product => <li key={product.id}><ProductCard product={product} onQuickView={setQuickView} pet={pet} variant="reference" /></li>)}</ReferenceRail></div>

  return <>
    <section id="day" className={styles.timeline} aria-labelledby="day-heading"><div className="wrap"><h2 id="day-heading" className="h-md">Spend a day with {label}.</h2><p className={styles.lede}>The rest of this page follows one day, in five stops. Every stop has what you would buy at that time. Tap one to jump there, or just keep scrolling.</p><ol className={styles.steps}>{STOPS.map(({ id, title, time, note, Icon }, i) => <li key={id}><a href={`#${id}`} className="day-step sq"><span className="ds-n">Stop {i + 1}</span><span className="ds-t"><Icon className="ico" aria-hidden="true" />{time}</span><b>{title}</b><small>{note}</small></a></li>)}</ol></div></section>

    <section id="morning" className={`${styles.chapter} ${styles.morning}`} aria-labelledby="morning-heading"><div className="wrap">
      <div className={styles.breakfastRow}>
        <div className={styles.breakfastHead}><Mark index={0} /><h2 id="morning-heading" className={styles.heading}>Breakfast for {label}.</h2><p className={styles.lede}>{pet === "dogs" ? "First the walk, then the bowl." : "The bowl will not fill itself."} Start the day with their favourites, or find something new below.</p></div>
        <ReferenceAnimation directory="/images/bowl/f" layers="b" count={40} start={0} mode="scroll" label="A blue bowl of kibble turning from a view above to a view from the side" className={styles.bowl} />
        <aside className={styles.usual}><div className={styles.rowHead}><h3>{previous.length ? "Order again" : "Breakfast picks"}</h3><Link href={user ? "/orders" : "/login?next=/orders"} className="link">{user ? "My orders" : "Sign in"}<ArrowRight size={15} aria-hidden="true" /></Link></div><p className={styles.small}>{previous.length ? "From your past orders. Choose an option to buy again." : user && !ordersLoaded ? "Finding your favourites…" : "A few favourites from the live food aisle."}</p>{breakfast.map(product => <div className={styles.orderRow} key={product.id}><span className={styles.orderImage}><ProductImage src={product.thumbnail || product.images?.[0]?.url} alt="" sizes="52px" /></span><b>{product.title}</b><button type="button" className="btn navy sm" onClick={() => setQuickView(product)} aria-label={`Choose options for ${product.title}`}>Choose<ArrowRight size={14} aria-hidden="true" /></button></div>)}{!breakfast.length && <p className={styles.small}>Explore the food aisle for their next favourite.</p>}<Link href="/profile/subscriptions" className={styles.subscription}><RefreshCw size={17} aria-hidden="true" />Manage your subscriptions<ArrowRight size={15} aria-hidden="true" /></Link></aside>
      </div>
      {rail(food, `Breakfast for ${label}`, `/products?pet=${pet}&cat=food`)}<NextStop index={1} />
    </div></section>

    <section id="lunch" className={`${styles.chapter} ${styles.lunch}`} aria-labelledby="lunch-heading"><div className="wrap"><Mark index={1} /><h2 id="lunch-heading" className={styles.heading}>Lunch break. Something light and tasty.</h2><p className={styles.lede}>Soft, gravy-rich pouches and tins for {label}. Easy to serve and easy to say yes to. Follow the feeding guidance on their pack.</p>
      {rail(wet, `Lunch for ${label}`, `/products?pet=${pet}&q=wet`, "All wet food")}
      <div className="row-head lunch-help"><h3 className="h-md">Need a hand while they eat?</h3><p className={styles.small}>Feeding guides and everyday care, whenever you need them.</p></div>
      <div className={styles.learnGrid}><div className={styles.guides}>{reading.map(guide => <Link href={guide.href} className={styles.guide} key={guide.href}><span className={styles.guideImage}><Image src={guide.image} alt="" fill sizes="(max-width: 600px) 90vw, (max-width: 1000px) 30vw, 22vw" /></span><span className="tag">{guide.category}{guide.readMinutes ? ` · ${guide.readMinutes} min read` : ""}</span><b>{guide.title}</b><span className="link">Read<ArrowRight size={16} aria-hidden="true" /></span></Link>)}</div><aside className={styles.careLinks}><p className={styles.eyebrow}>Kudlz &amp; Care</p>{[["Feeding & nutrition", "/kudlz-care?topic=nutrition", "Make sense of mealtimes"], ["Your pet's profile", "/profile/pets", "Keep their details together"], ["Customer support", "/support", "Help with your order"]].map(([title, href, description]) => <Link href={href} key={href}><span><b>{title}</b><small>{description}</small></span><ArrowRight size={17} aria-hidden="true" /></Link>)}<Link href="/kudlz-care">All care guides<ArrowRight size={17} aria-hidden="true" /></Link></aside></div><NextStop index={2} />
    </div></section>

    <section id="sunset" className={`${styles.chapter} ${styles.sunset}`} aria-labelledby="sunset-heading"><div className="wrap"><Mark index={2} /><h2 id="sunset-heading" className={styles.heading}>Walkies o&apos;clock. The neighbourhood&apos;s out.</h2><p className={styles.lede}>{pet === "dogs" ? "Golden hour, park pals, a thousand interesting smells. Then home, with the essentials sorted." : `${name || "Your cat"} watches the parade from the window. You browse the aisles.`}</p><div className={styles.bento}>{[{ image: "collage-festive", alt: "A dog and cat at home in festive light" }, { image: "collage-products", alt: "A dog and cat with their food and toys" }, { image: "collage-pack", alt: "A group of eight different dogs" }, { image: "beagle-orange", alt: "A beagle relaxing on an orange background" }].map(({ image, alt }) => <figure key={image} className={`b${image === "collage-festive" ? 1 : image === "collage-products" ? 2 : image === "collage-pack" ? 3 : 4}`}><Image src={`/images/photos/${image}.webp`} alt={alt} fill sizes="(max-width: 700px) 90vw, 50vw" /></figure>)}</div><NothingWall /><NextStop index={3} /></div></section>
    {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
  </>
}
