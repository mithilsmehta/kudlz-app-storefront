"use client"

import Image from "next/image"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowRight, Camera, Moon, Sparkles, Sun, Sunrise, Sunset } from "lucide-react"
import { getCommunityPhotos, getCustomerOrders, getMyCommunityPhotos, type CommunityPhoto, type MyCommunityPhoto, type Product } from "@/lib/api"
import { getCategory, getPetTypes } from "@/lib/productFacets"
import type { HomeGuide } from "@/lib/homeChaptersTypes"
import { useActivePet } from "@/context/ActivePetContext"
import { useAuth } from "@/context/AuthContext"
import { useHomepageField, useHomeCopy, useHomeImage, useHomeImageAlt } from "@/lib/useSiteContent"
import ProductCard from "@/components/ProductCard"
import QuickViewModal from "@/components/products/QuickViewModal"
import ProductImage from "@/components/ProductImage"
import ReferenceAnimation from "./ReferenceAnimation"
import ReferenceRail from "./ReferenceRail"
import CommunityPhotoModal from "./CommunityPhotoModal"
import MyCommunityPhotoDialog from "./MyCommunityPhotoDialog"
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

// `photo` is each timeline card's picture; Strapi can replace it under day.stop-<id>-photo.
const STOPS = [
  { id: "morning", time: "7:30 am", title: "Breakfast", note: "Their food, and a fresh start to the day.", Icon: Sunrise, photo: "/images/photos/collage-products.webp" },
  { id: "lunch", time: "1:00 pm", title: "Lunch", note: "A light midday meal, and a little help.", Icon: Sun, photo: "/images/photos/community-03.webp" },
  { id: "sunset", time: "6:15 pm", title: "Evening walk", note: "Golden hour and pets doing nothing at all.", Icon: Sunset, photo: "/images/photos/community-10.webp" },
  { id: "dusk", time: "8:00 pm", title: "Celebrate", note: "Festive outfits and treats for the guests.", Icon: Sparkles, photo: "/images/photos/festive-pair.webp" },
  { id: "night", time: "10:30 pm", title: "Give back", note: "Kudlz Karma, for people who keep caring.", Icon: Moon, photo: "/images/scenes/night-street-sm.webp" },
]

function Mark({ index }: { index: number }) {
  const t = useHomeCopy()
  const { id, Icon, title: titleDefault, time: timeDefault } = STOPS[index]
  return <span className="mark in"><Icon className="ico" aria-hidden="true" /><span className="t">{t(`stops.${id}.time`, timeDefault)}</span><span className="p">{t(`stops.${id}.title`, titleDefault)}</span></span>
}

function NextStop({ index }: { index: number }) {
  const t = useHomeCopy()
  return <a href={`#${STOPS[index].id}`} className={styles.next}><span className="ns-l">{t("day.next-stop", "Next stop")}</span><span className="ns-t">{t(`stops.${STOPS[index].id}.time`, STOPS[index].time)}</span><b>{t(`stops.${STOPS[index].id}.title`, STOPS[index].title)}</b><ArrowRight className="ico" aria-hidden="true" /></a>
}

// 06, 08 and 09 are cropped headless at the source, so they stay out of the rotation.
const NW_PHOTOS = [1, 2, 3, 4, 5, 7, 10, 11, 12].map(n => `community-${String(n).padStart(2, "0")}`)
const NW_INTERVAL_MS = 5000
const NW_HASHTAGS = ["#KUDLZCare", "#KUDLZTales"]

const NW_TILE_COUNT = NW_PHOTOS.length
// Approved community photos to choose from; the wall shuffles them so every visit shows a different mix.
const NW_COMMUNITY_LIMIT = 48

// One wall slot: an approved community upload (remote URL) or a fixed photo from /public.
type WallPhoto = { key: string; remote: string } | { key: string; local: string }

/** Fisher–Yates shuffle into a new array. */
function shuffled<T>(items: T[]): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function WallPhotoLayers({ photo }: { photo: WallPhoto }) {
  // Blurred fill behind the whole photo, so any aspect ratio fills the tile without cropping.
  return "remote" in photo
    // Uploads come from the media bucket, which next/image may not have in remotePatterns, so a plain <img>.
    // eslint-disable-next-line @next/next/no-img-element
    ? <><img src={photo.remote} alt="" loading="lazy" decoding="async" className="nw-fill nw-remote" /><img src={photo.remote} alt="" loading="lazy" decoding="async" className="nw-img nw-remote" /></>
    : <><Image src={photo.local} alt="" fill sizes="(max-width: 900px) 30vw, 18vw" className="nw-fill" /><Image src={photo.local} alt="" fill sizes="(max-width: 900px) 30vw, 18vw" className="nw-img" /></>
}

function NothingWall() {
  const t = useHomeCopy()
  const img = useHomeImage()
  const imgAlt = useHomeImageAlt()
  const [uploadOpen, setUploadOpen] = useState(false)
  const { user } = useAuth()
  const [community, setCommunity] = useState<CommunityPhoto[]>([])
  const [mine, setMine] = useState<MyCommunityPhoto[]>([])
  const [ownOpen, setOwnOpen] = useState<MyCommunityPhoto | null>(null)
  const closeOwn = useCallback(() => setOwnOpen(null), [])
  const closeUpload = useCallback(() => setUploadOpen(false), [])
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
        timer = setInterval(() => setFrame(current => current + 1), NW_INTERVAL_MS)
      }
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update() })
    observer.observe(wall)
    document.addEventListener("visibilitychange", update)
    motion.addEventListener("change", update)
    return () => { clearInterval(timer); observer.disconnect(); document.removeEventListener("visibilitychange", update); motion.removeEventListener("change", update) }
  }, [paused])
  // Approved uploads, shuffled once per page load, go first in the rotation; the fixed photos follow so the wall is always full.
  useEffect(() => {
    let live = true
    getCommunityPhotos(NW_COMMUNITY_LIMIT).then(photos => { if (live) setCommunity(shuffled(photos)) }).catch(() => {})
    return () => { live = false }
  }, [])
  // The signed-in shopper's own photos (pending too: /mine is theirs alone). Their newest is pinned to tile 1.
  const customerId = user?.id ?? null
  const refreshMine = useCallback(() => {
    if (!customerId) { setMine([]); return () => {} }
    let live = true
    getMyCommunityPhotos().then(photos => { if (live) setMine(photos) }).catch(() => {})
    return () => { live = false }
  }, [customerId])
  useEffect(() => refreshMine(), [refreshMine])
  const pinned = mine[0] ?? null
  const ownIds = new Set(mine.map(photo => photo.id))
  const wallPhotos: WallPhoto[] = [
    ...community.filter(photo => !ownIds.has(photo.id)).map(photo => ({ key: `cp-${photo.id}`, remote: photo.image_url })),
    ...NW_PHOTOS.map(photo => ({ key: photo, local: img(`day.wall-${photo}`, `/images/photos/${photo}.webp`) })),
  ]
  // With a pinned photo, tile 1 holds still and the other tiles rotate through the pool.
  const rotatingOffset = pinned ? 1 : 0
  return <div ref={ref} className={styles.wall}>
    <div className={styles.wallCopy}><h3 className={styles.heading}>{t("day.my-pet-hard-at-work-doing", "My pet, hard at work doing nothing.")}</h3><p className={styles.lede}>{t("day.wall-lede-community", "Share your pet's quiet moments and stories with the community. Tag them #KUDLZCare and #KUDLZTales.")}</p><ul className="nw-tags" aria-label={t("day.wall-tags-label", "Community hashtags")}>{NW_HASHTAGS.map(tag => <li key={tag} className="nw-tag">{tag}</li>)}</ul><button type="button" className={`${styles.navyButton} nw-upload`} aria-haspopup="dialog" onClick={() => setUploadOpen(true)}><Camera size={17} aria-hidden="true" />{t("day.wall-upload", "Upload your pet's photo")}</button><CommunityPhotoModal open={uploadOpen} onClose={closeUpload} onSubmitted={refreshMine} /></div>
    <div className="nw-gallery" role="group" aria-label={t("day.dogs-and-cats-enjoying-quiet-moments", "Dogs and cats enjoying quiet moments")}>
      <div className="nw-tiles">{Array.from({ length: NW_TILE_COUNT }, (_, tile) => pinned && tile === 0
        ? <button type="button" className="nw-tile nw-own" key={`own-${pinned.id}`} aria-haspopup="dialog" aria-label={t("day.wall-your-photo-options", "Your photo. Open to remove it.")} onClick={() => setOwnOpen(pinned)}>
          <span className="nw-photo is-active"><WallPhotoLayers photo={{ key: `own-${pinned.id}`, remote: pinned.image_url }} /></span>
          <span className="nw-own-label">{t("day.wall-your-photo", "Your photo")}{pinned.status === "pending" && <small>{t("day.wall-waiting-review", "Waiting for review")}</small>}</span>
        </button>
        : <div className="nw-tile" key={tile}>
        {[0, 1].map(layer => {
          // Alternate two persistent layers so the outgoing photo stays in place during the fade.
          const generation = frame % 2 === layer ? frame : frame - 1
          const slot = tile - rotatingOffset + generation
          const photo = wallPhotos[((slot % wallPhotos.length) + wallPhotos.length) % wallPhotos.length]
          return <span key={layer} className={frame % 2 === layer ? "nw-photo is-active" : "nw-photo"}>
            <WallPhotoLayers photo={photo} />
          </span>
        })}
      </div>)}</div>
      <MyCommunityPhotoDialog photo={ownOpen} onClose={closeOwn} onRemoved={() => { const id = ownOpen?.id; setMine(current => current.filter(photo => photo.id !== id)); setCommunity(current => current.filter(photo => photo.id !== id)) }} />
      <button type="button" className="nw-toggle" onClick={() => setPaused(current => !current)} aria-pressed={paused}>{paused ? t("day.wall-resume", "Resume slideshow") : t("day.wall-pause", "Pause slideshow")}</button>
    </div>
  </div>
}

export default function DaytimeChapters({ products, guides }: { products: Product[]; guides: HomeGuide[] }) {
  const t = useHomeCopy()
  const img = useHomeImage()
  const imgAlt = useHomeImageAlt()
  const { activePet, petView } = useActivePet()
  const { user } = useAuth()
  const pet = petView ?? (activePet?.type === "cat" ? "cats" : "dogs")
  const species = pet === "cats" ? "cat" : "dog"
  const name = activePet && activePet.type === species ? activePet.name.trim() : ""
  const label = name || `your ${species}`
  const fill = (text: string) => text.replace("{name}", label)
  const dayTitle = useHomepageField("dayTitle", "Life Through {name}’s Eyes")
  const dayLede = useHomepageField("dayLede", "The rest of this page follows one day, in five stops. Every stop has what you would buy at that time. Tap one to jump there, or just keep scrolling.")
  const breakfastTitle = useHomepageField("breakfastTitle", "Breakfast for {name}.")
  const lunchTitle = useHomepageField("lunchTitle", "Lunch break. Something light and tasty.")
  const lunchLede = useHomepageField("lunchLede", "Soft, gravy-rich pouches and tins for {name}. Easy to serve and easy to say yes to. Follow the feeding guidance on their pack.")
  const sunsetTitle = useHomepageField("sunsetTitle", "Walkies o'clock. The neighborhood's out.")
  const [quickView, setQuickView] = useState<Product | null>(null)
  const [ordered, setOrdered] = useState<string[]>([])
  const [ordersLoaded, setOrdersLoaded] = useState(false)
  // Keyed on the id: the user object is replaced on every re-read of the same customer.
  const userId = user?.id
  useEffect(() => {
    let live = true
    setOrdered([])
    setOrdersLoaded(false)
    if (!userId) return
    void getCustomerOrders().then(orders => {
      if (!live) return
      setOrdered([...new Set(orders.flatMap(order => order.items?.map(item => item.product_id).filter((id): id is string => Boolean(id)) ?? []))])
      setOrdersLoaded(true)
    })
    return () => { live = false }
  }, [userId])
  const food = products.filter(product => getPetTypes(product).includes(pet) && (getCategory(product) === "food" || /\b(food|kibble)\b/i.test((product.categories ?? []).map(c => c.name).join(" "))))
  const wet = food.filter(product => /wet|gravy|pouch|canned|tuna|mackerel/i.test([product.title, ...(product.categories ?? []).map(c => c.name)].join(" ")))
  const previous = ordered.map(id => food.find(product => product.id === id)).filter((product): product is Product => Boolean(product)).slice(0, 3)
  const breakfast = previous.length ? previous : food.slice(0, 3)
  const reading = guides.filter(guide => !guide.species || guide.species === species).slice(0, 3)
  const rail = (items: Product[], title: string, href: string, linkLabel = t("day.shop-all", "Shop all")) => items.length > 0 && <div className={styles.railBlock}><div className={styles.rowHead}><h3 className="h-md">{title}</h3><Link prefetch={false} href={href} className="link">{linkLabel}<ArrowRight size={17} aria-hidden="true" /></Link></div><ReferenceRail>{items.slice(0, 24).map(product => <li key={product.id}><ProductCard product={product} onQuickView={setQuickView} pet={pet} variant="reference" /></li>)}</ReferenceRail></div>

  return <>
    <section id="day" className={styles.timeline} aria-labelledby="day-heading"><div className="wrap"><h2 id="day-heading" className="h-md">{dayTitle.replace("{name}", name || "Your Fur Baby")}</h2><p className={styles.lede}>{fill(dayLede)}</p><ol className={styles.steps}>{STOPS.map(({ id, title, time, note, Icon, photo }) => <li key={id}><a href={`#${id}`} className="day-step sq"><span className="ds-img"><Image src={img(`day.stop-${id}-photo`, photo)} alt="" fill sizes="(max-width: 640px) 64px, (max-width: 1100px) 30vw, 18vw" /></span><span className="ds-t"><Icon className="ico" aria-hidden="true" />{t(`stops.${id}.time`, time)}</span><b>{t(`stops.${id}.title`, title)}</b><small>{t(`stops.${id}.note`, note)}</small></a></li>)}</ol></div></section>

    <section id="morning" className={`${styles.chapter} ${styles.morning}`} aria-labelledby="morning-heading"><div className="wrap">
      <div className={styles.breakfastRow}>
        <div className={styles.breakfastHead}><Mark index={0} /><h2 id="morning-heading" className={styles.heading}>{fill(breakfastTitle)}</h2><p className={styles.lede}>{pet === "dogs" ? t("day.breakfast-lede-dog", "First the walk, then the bowl.") : t("day.breakfast-lede-cat", "The bowl will not fill itself.")} {t("day.breakfast-lede-tail", "Start the day with their favorites, or find something new below.")}</p></div>
        <ReferenceAnimation name="bowl" directory="/images/bowl/f" layers="b" count={40} start={0} mode="scroll" label={t("day.a-blue-bowl-of-kibble-turning", "A blue bowl of kibble turning from a view above to a view from the side")} className={styles.bowl} />
        <aside className={styles.usual}><div className={styles.rowHead}><h3>{previous.length ? t("day.order-again-title", "Order again") : t("day.breakfast-picks", "Breakfast picks")}</h3><Link prefetch={false} href={user ? "/orders" : "/login?next=/orders"} className="link">{user ? t("day.my-orders", "My orders") : t("day.sign-in", "Sign in")}<ArrowRight size={15} aria-hidden="true" /></Link></div><p className={styles.small}>{previous.length ? t("day.from-past-orders", "From your past orders. Choose an option to buy again.") : user && !ordersLoaded ? t("day.finding-favorites", "Finding your favorites…") : t("day.favorites-from-aisle", "A few favorites from the live food aisle.")}</p>{breakfast.map(product => <div className={styles.orderRow} key={product.id}><span className={styles.orderImage}><ProductImage src={product.thumbnail || product.images?.[0]?.url} alt="" sizes="52px" /></span><b>{product.title}</b><button type="button" className="btn navy sm" onClick={() => setQuickView(product)} aria-label={`Choose options for ${product.title}`}>{t("day.choose", "Choose")}<ArrowRight size={14} aria-hidden="true" /></button></div>)}{!breakfast.length && <p className={styles.small}>{t("day.explore-the-food-aisle-for-their", "Explore the food aisle for their next favorite.")}</p>}{/* Hidden for now: <Link prefetch={false} href="/profile/subscriptions" className={styles.subscription}><RefreshCw size={17} aria-hidden="true" />{t("day.manage-your-subscriptions", "Manage your subscriptions")}<ArrowRight size={15} aria-hidden="true" /></Link> */}</aside>
      </div>
      {rail(food, `Breakfast for ${label}`, `/products?pet=${pet}&cat=food`)}<NextStop index={1} />
    </div></section>

    <section id="lunch" className={`${styles.chapter} ${styles.lunch}`} aria-labelledby="lunch-heading"><div className="wrap"><Mark index={1} /><h2 id="lunch-heading" className={styles.heading}>{fill(lunchTitle)}</h2><p className={styles.lede}>{fill(lunchLede)}</p>
      {rail(wet, `Lunch for ${label}`, `/products?pet=${pet}&q=wet`, t("day.all-wet-food", "All wet food"))}
      <div className="row-head lunch-help"><h3 className="h-md">{t("day.need-a-hand-while-they-eat", "Need a hand while they eat?")}</h3><p className={styles.small}>{t("day.feeding-guides-and-everyday-care-whenever", "Feeding guides and everyday care, whenever you need them.")}</p></div>
      <div className={styles.learnGrid}><div className={styles.guides}>{reading.map(guide => <Link prefetch={false} href={guide.href} className={styles.guide} key={guide.href}><span className={styles.guideImage}><Image src={guide.image} alt="" fill sizes="(max-width: 600px) 90vw, (max-width: 1000px) 30vw, 22vw" /></span><span className="tag">{guide.category}{guide.readMinutes ? ` · ${guide.readMinutes} ${t("day.min-read", "min read")}` : ""}</span><b>{guide.title}</b><span className="link">{t("day.read", "Read")}<ArrowRight size={16} aria-hidden="true" /></span></Link>)}</div><aside className={styles.careLinks}><p className={styles.eyebrow}>{t("day.kudlz-care", "Kudlz & Care")}</p>{[["Feeding & nutrition", "/kudlz-care?topic=nutrition", "Make sense of mealtimes"], ["Your pet's profile", "/profile/pets", "Keep their details together"], ["Customer support", "/support", "Help with your order"]].map(([title, href, description], n) => <Link prefetch={false} href={href} key={href}><span><b>{t(`day.care-link-${n + 1}-title`, title)}</b><small>{t(`day.care-link-${n + 1}-note`, description)}</small></span><ArrowRight size={17} aria-hidden="true" /></Link>)}<Link prefetch={false} href="/kudlz-care">{t("day.all-care-guides", "All care guides")}<ArrowRight size={17} aria-hidden="true" /></Link></aside></div><NextStop index={2} />
    </div></section>

    <section id="sunset" className={`${styles.chapter} ${styles.sunset}`} aria-labelledby="sunset-heading"><div className="wrap"><Mark index={2} /><h2 id="sunset-heading" className={styles.heading}>{fill(sunsetTitle)}</h2><p className={styles.lede}>{pet === "dogs" ? t("day.sunset-lede-dog", "Golden hour, park pals, a thousand interesting smells. Then home, with the essentials sorted.") : t("day.sunset-lede-cat", "{name} watches the parade from the window. You browse the aisles.").replace("{name}", name || "Your cat")}</p><div className={styles.bento}>{[{ image: "collage-festive", alt: "A dog and cat at home in festive light" }, { image: "collage-products", alt: "A dog and cat with their food and toys" }, { image: "collage-pack", alt: "A group of eight different dogs" }, { image: "beagle-orange", alt: "A beagle relaxing on an orange background" }].map(({ image, alt }) => <figure key={image} className={`b${image === "collage-festive" ? 1 : image === "collage-products" ? 2 : image === "collage-pack" ? 3 : 4}`}><Image src={img(`day.bento-${image.replace(/^collage-/, "")}`, `/images/photos/${image}.webp`)} alt={imgAlt(`day.bento-${image.replace(/^collage-/, "")}`, alt)} fill sizes="(max-width: 700px) 90vw, 50vw" /></figure>)}</div><NothingWall /><NextStop index={3} /></div></section>
    {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
  </>
}
