"use client"

/**
 * ============================================================
 * CHRISTMAS 2026 — "Christmas with Your Fur Babies"
 * ============================================================
 *
 * The homepage's Christmas decorations, in one code-split chunk. HomeClient
 * mounts this only on "/" and only while lib/seasonal says Christmas is live;
 * nothing else in the app imports it.
 *
 * Every decoration is an overlay portalled into the existing markup (see
 * anchors.tsx), aria-hidden and pointer-events: none unless noted, so the
 * homepage's layout, content, links and forms are untouched. Header and footer
 * decorations live here too: they exist only while this homepage component is
 * mounted, so no other route can show them.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { useActivePet } from "@/context/ActivePetContext"
import { useHomeCopy } from "@/lib/useSiteContent"
import { INTENSITY } from "@/lib/seasonal"
import { useSeason } from "@/components/seasonal/SeasonContext"
import { CSS, s } from "./styles"
import { ASSET, ChristmasTree } from "./art"
import { Anchor, AnchorAll, DomWatch, useMobile, useReducedMotion } from "./anchors"
import { Burst, LightString, SantaFlight, Snowfall, useSeasonRoot } from "./effects"

/**
 * Static artwork as a background-image span (not <img>): the homepage styles its
 * own images broadly (e.g. `.hero-pet img { inset: 0; width: 100% }`), and a span
 * cannot be caught by those rules. The aspect ratio comes from each SVG's viewBox.
 */
const RATIO: Record<string, string> = {
  "santa-hat": "150/100", scarf: "200/160", "gift-paw": "120/124", "gift-paw-orange": "120/124", "gift-stack": "220/170",
  "ornament-bone": "80/104", "ornament-fish": "90/104", "ornament-bauble": "80/110", star: "80/110", bell: "1",
  "candy-cane": "70/160", snowflake: "1", "snowflake-sky": "1", "ribbon-bow": "170/130", "holly-corner": "220/180",
}
const Art = ({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) => (
  <span className={`${s.art} ${className ?? ""}`} style={{ backgroundImage: `url(${ASSET(name)})`, aspectRatio: RATIO[name], ...style }} />
)

export default function ChristmasHome() {
  const { features, intensity, campaign } = useSeason()
  const mobile = useMobile()
  const reduced = useReducedMotion()
  useSeasonRoot("christmas")
  if (!campaign) return null
  const level = INTENSITY[intensity]
  const device = mobile ? campaign.device.mobile : campaign.device.desktop
  const flakes = features.snowfall ? Math.round(device.snowflakes * level.snow) : 0
  const twinkle = level.twinkle

  return (
    <DomWatch>
      <style data-kz-festive="">{CSS}</style>
      <HeaderDecor lights={features.headerLights} hat={features.logoHat} swags={features.streamers} twinkle={twinkle} />
      <HeroDecor flakes={flakes} tree={features.tree && device.showHeroTree} gifts={features.giftBoxes} accessories={features.petAccessories} greeting={features.seasonalContent} />
      {features.santaSleigh && level.santa && !reduced && <SantaFlight {...campaign.santa} scale={device.santaScale} />}
      <PetCardsDecor gifts={features.giftBoxes} holly={features.streamers || features.seasonalContent} />
      {features.offersDecor && <OffersDecor gifts={features.giftBoxes} />}
      {features.journeyDecor && <JourneyDecor twinkle={twinkle} lights={features.headerLights} />}
      {features.journeyDecor && <GreeneryDecor twinkle={twinkle} lights={features.headerLights} />}
      <CelebrateDecor tree={features.tree && !mobile} gifts={features.giftBoxes} hats={features.petAccessories} snow={features.snowfall} mobile={mobile} />
      <NightDecor lights={features.journeyDecor} hats={features.petAccessories} gifts={features.giftBoxes} twinkle={twinkle} corner={features.journeyDecor} />
      {features.footerDecor && <FooterDecor twinkle={twinkle} gifts={features.giftBoxes} />}
    </DomWatch>
  )
}

/* ---------------------------------------------------------------- header */

/** Where a hat's brim sits on a pet, as fractions of the picture as drawn (after object-fit), its width as a fraction of that width, and its tilt in degrees. */
type Pin = { x: number; y: number; w: number; r: number }
/** The brim's centre in santa-hat.svg (150×100): every hat is placed and tilted about this point. */
const BRIM = { x: .453, y: .84, ratio: 100 / 150 }

/** The rectangle the picture is actually painted in, inside its <img> box (object-fit cover/contain, object-position %). */
function paintedBox(img: HTMLImageElement, r: DOMRect) {
  const cs = getComputedStyle(img), nw = img.naturalWidth, nh = img.naturalHeight
  if (!nw || !nh || (cs.objectFit !== "cover" && cs.objectFit !== "contain")) return { x: 0, y: 0, w: r.width, h: r.height }
  const k = (cs.objectFit === "cover" ? Math.max : Math.min)(r.width / nw, r.height / nh), w = nw * k, h = nh * k
  const [px, py] = cs.objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : .5))
  return { x: (r.width - w) * px, y: (r.height - h) * (py ?? .5), w, h }
}

/**
 * A Santa hat pinned to an existing picture (the logo, a pet photo) by measuring it, so it stays on the
 * pet's head at any size or crop. `place` maps the picture's src to a Pin, or null to skip (e.g. a CMS
 * image whose artwork we haven't fitted).
 */
function PinnedHat({ img, place, className }: { img: string; place: (src: string) => Pin | null; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [pos, setPos] = useState<CSSProperties | null>(null)
  useLayoutEffect(() => {
    const host = ref.current?.closest<HTMLElement>("[data-kz-festive]")
    const target = host?.parentElement?.querySelector<HTMLImageElement>(img)
    if (!host || !target) return
    const update = () => {
      const pin = place(target.currentSrc || target.src)
      const h = host.getBoundingClientRect(), r = target.getBoundingClientRect()
      // never show a hat floating on its own while the pet's picture is still loading
      if (!pin || !r.width || !target.complete || !target.naturalWidth) return setPos(null)
      const b = paintedBox(target, r), w = b.w * pin.w
      setPos({ left: r.left - h.left + b.x + b.w * pin.x - w * BRIM.x, top: r.top - h.top + b.y + b.h * pin.y - w * BRIM.ratio * BRIM.y, width: w, transform: `rotate(${pin.r}deg)` })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(target); ro.observe(host)
    const mo = new MutationObserver(update)
    mo.observe(target, { attributes: true, attributeFilter: ["src", "srcset"] })
    target.addEventListener("load", update)
    return () => { ro.disconnect(); mo.disconnect(); target.removeEventListener("load", update) }
    // place is a module-level function per call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img])
  return <span ref={ref} className={`${s.art} ${s.pinned} ${className ?? ""}`} style={{ backgroundImage: `url(${ASSET("santa-hat")})`, aspectRatio: RATIO["santa-hat"], ...(pos ?? { display: "none" }) }} />
}

/** On the two pets drawn inside the logo: the cat in the "U" and the dog in the "L". Kept below the announcement bar. */
const LOGO_CAT_HAT = (): Pin => ({ x: .268, y: .1, w: .1, r: -12 })
const LOGO_DOG_HAT = (): Pin => ({ x: .668, y: .1, w: .11, r: 10 })
/** On the sleeping pet in the "Goodnight" card; only the default artwork is fitted. */
const SLEEPY_HAT = (src: string): Pin | null =>
  /dog-curled/.test(src) ? { x: .8, y: .22, w: .32, r: 18 } : /cat-sit/.test(src) ? { x: .52, y: .137, w: .4, r: -4 } : null
/** On the KUDLZ dog sticker in the sunset card (fixed artwork). */
const STICKER_HAT = (): Pin => ({ x: .5, y: .03, w: .34, r: -8 })
/** On the dog and cat in the celebrate photo; only the default photo is fitted. */
const PHOTO_DOG_HAT = (src: string): Pin | null => (/festive-pair/.test(src) ? { x: .49, y: .145, w: .15, r: 6 } : null)
const PHOTO_CAT_HAT = (src: string): Pin | null => (/festive-pair/.test(src) ? { x: .667, y: .638, w: .115, r: 10 } : null)

const LogoHat = () => <><PinnedHat img='a[href="/"] img' place={LOGO_CAT_HAT} className={s.logoHat} /><PinnedHat img='a[href="/"] img' place={LOGO_DOG_HAT} className={s.logoHat} /></>

function HeaderDecor({ lights, hat, swags, twinkle }: { lights: boolean; hat: boolean; swags: boolean; twinkle: boolean }) {
  if (!lights && !hat && !swags) return null
  const desktop = 'nav[aria-label="Main navigation"]'
  const phone = "div.md\\:hidden[data-home-vision-surface]"
  return <>
    <Anchor target={desktop} className={s.navHost} pauseOffscreen={false}>
      {lights && <LightString className={s.navLights} twinkle={twinkle} />}
      {swags && <><Art name="holly-corner" className={`${s.navSwag} ${s.navSwagL}`} /><Art name="holly-corner" className={`${s.navSwag} ${s.navSwagR}`} /></>}
      {/* no hanging ornaments here: they dangled onto the hero pet's Santa hat */}
      {hat && <LogoHat />}
    </Anchor>
    <Anchor target={phone} className={s.navHost} pauseOffscreen={false}>
      {lights && <LightString className={s.phoneLights} period={44} twinkle={twinkle} />}
      {hat && <LogoHat />}
    </Anchor>
  </>
}

/* ---------------------------------------------------------------- hero */

function usePetName() {
  const { activePet } = useActivePet()
  const [name, setName] = useState("")
  useEffect(() => {
    const read = () => {
      let saved = ""
      try { saved = localStorage.getItem("kudlz_home_pet_name") || "" } catch {}
      setName((saved || activePet?.name || "").trim())
    }
    read()
    // The hero saves the name on submit/pick; re-read after its handlers run.
    const later = () => setTimeout(read, 60)
    const hero = document.getElementById("welcome")
    hero?.addEventListener("submit", later, true)
    hero?.addEventListener("click", later, true)
    return () => { hero?.removeEventListener("submit", later, true); hero?.removeEventListener("click", later, true) }
  }, [activePet?.name])
  return name
}

function HeroGreeting() {
  const t = useHomeCopy()
  const name = usePetName()
  const text = name ? t("christmas.greeting-named", "Merry Christmas, {name}!").replace("{name}", name) : t("christmas.greeting", "Santa Paws is coming to town!")
  return <span className={s.greeting} key={text}><Art name="star" className={s.greetingStar} />{text}</span>
}

/** Tap/click the pet: a small burst of stars and snowflakes (the existing greet hop still runs). */
function StageBursts() {
  const ref = useRef<HTMLSpanElement>(null)
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([])
  const remove = useCallback((id: number) => setBursts((b) => b.filter((x) => x.id !== id)), [])
  useEffect(() => {
    const stage = ref.current?.closest("[data-kz-festive]")?.parentElement
    if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let id = 0
    const down = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      setBursts((b) => [...b.slice(-2), { id: ++id, x: e.clientX - r.left, y: e.clientY - r.top }])
    }
    stage.addEventListener("pointerdown", down as EventListener)
    return () => stage.removeEventListener("pointerdown", down as EventListener)
  }, [])
  return <span ref={ref} className={s.fill}>{bursts.map((b) => <Burst key={b.id} x={b.x} y={b.y} onDone={() => remove(b.id)} />)}</span>
}

function HeroDecor({ flakes, tree, gifts, accessories, greeting }: { flakes: number; tree: boolean; gifts: boolean; accessories: boolean; greeting: boolean }) {
  return <>
    {flakes > 0 && <Anchor target="#welcome .hero-card" className={s.fill}><Snowfall count={flakes} tone="sky" seed={3} /></Anchor>}
    <Anchor target="#welcome .hero-stage" className={s.fill} readable={greeting}>
      {tree && <ChristmasTree className={s.heroTree} />}
      {gifts && <span className={s.heroGifts}><Art name="gift-paw" className={s.heroGiftA} /><Art name="gift-paw-orange" className={s.heroGiftB} /><Art name="candy-cane" className={s.heroCane} /></span>}
      {greeting && <HeroGreeting />}
      <StageBursts />
    </Anchor>
    {accessories && (
      <Anchor target="#welcome .hero-pet" className={s.fill}>
        <RigPiece pet="dog" piece="scarf" />
        <RigPiece pet="cat" piece="scarf" />
        <RigPiece pet="dog" piece="hat" />
        <RigPiece pet="cat" piece="hat" />
      </Anchor>
    )}
  </>
}

/* ---------------------------------------------------------------- hero hat that rides the pet's head
 * The hero pets are same-origin WebGL "rigs" (public/profile-design/pets/*-reactive.html) whose heads
 * turn toward the pointer, tilt and hop. A hat glued to the image would slide off, so each frame the
 * head's current transform is read from the rig (the dog exposes `__dog.evaluate`, the cat `__cat.state`,
 * whose head formula is mirrored here) and applied to the hat. The rig files are not modified. Before a
 * rig has loaded (or without WebGL) the rest pose is used, which lines up with the static image.        */
type M2 = number[]
const mul2 = (A: M2, B: M2): M2 => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]]
const inv2 = (A: M2): M2 => { const d = A[0] * A[3] - A[1] * A[2], a = A[3] / d, b = -A[1] / d, c = -A[2] / d, e = A[0] / d; return [a, b, c, e, -(a * A[4] + c * A[5]), -(b * A[4] + e * A[5])] }
const ap2 = (A: M2, p: number[]) => [A[0] * p[0] + A[2] * p[1] + A[4], A[1] * p[0] + A[3] * p[1] + A[5]]
const T2 = (x: number, y: number): M2 => [1, 0, 0, 1, x, y]
const about2 = (p: number[], M: M2) => mul2(T2(p[0], p[1]), mul2(M, T2(-p[0], -p[1])))
const Rdeg = (a: number): M2 => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return [c, -n, n, c, 0, 0] } // the cat rig's convention
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const eio = (v: number) => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2

/** Rig geometry (rig canvas pixels): the frame, canvas size and hop height/duration of each pet, and for each
 *  piece the point it is fixed at (hat: brim centre on the crown; scarf: neckband centre), width and resting tilt. */
const RIG = {
  dog: { frame: ".hp-rig", size: [906, 1737], hop: [82, 860], hat: { at: [470, 462], width: 250, tilt: -8 }, scarf: { at: [456, 788], width: 235, tilt: 0 } },
  cat: { frame: ".hp-crig", size: [906, 1736], hop: [70, 760], hat: { at: [458, 546], width: 330, tilt: -6 }, scarf: { at: [459, 978], width: 265, tilt: 0 } },
} as const
type Piece = "hat" | "scarf"
/** Where each piece's fixing point sits in its artwork, as fractions of the art box (also its transform-origin). */
const PIECE_ORIGIN: Record<Piece, [number, number]> = { hat: [BRIM.x, BRIM.y], scarf: [.5, .375] }

/** Height of the hat's crown above its brim centre, as a fraction of its width (santa-hat.svg). */
const HAT_RISE = 65 / 150

type RigState = { t: number; v: number; px: number; py: number; x: number; roll: number; hopT: number }
type RigWin = Window & {
  __dog?: { state: RigState; evaluate: (f: number, t: number, v: number, px: number, py: number, wag: number[], x: number) => { world: (k: string) => M2 } }
  __cat?: { state: RigState }
  KUDLZ_RIG?: { size: [number, number]; cam: { x: number; y: number; ortho: number }; nodes: Record<"head" | "body", { Wr: M2 }> }
}

/** The current transform of the pet's head (hat) or body (scarf), in rig canvas pixels, and its hop lift. */
function rigPose(pet: "dog" | "cat", piece: Piece, win: RigWin | null | undefined, live: boolean): { M: M2; hopPx: number } {
  const cfg = RIG[pet], node = piece === "hat" ? "head" : "body"
  let M: M2 = [1, 0, 0, 1, 0, 0], hopT = -1
  try {
    if (live && pet === "dog" && win?.__dog && win.KUDLZ_RIG) {
      const st = win.__dog.state, R = win.KUDLZ_RIG, [W, H] = R.size, ps = R.cam.ortho / Math.max(W, H)
      const C: M2 = [1 / ps, 0, 0, -1 / ps, W / 2 - R.cam.x / ps, H / 2 + R.cam.y / ps]
      const world: M2 = win.__dog.evaluate(0, st.t, st.v, st.px, st.py, [0, 0, 0, 0], st.x).world(node)
      M = mul2(C, mul2(world, mul2(inv2(R.nodes[node].Wr), inv2(C))))
      hopT = st.hopT
    } else if (live && pet === "cat" && win?.__cat) {
      const q = win.__cat.state, ex = eio(clamp01((q.x * 24 - 3) / 14))
      const body = about2([458, 1625], Rdeg(-q.t * 1.2))
      M = piece === "scarf" ? body : mul2(body, about2([456, 780], mul2(T2(q.t * 12, -q.v * 9 - 2 * ex), Rdeg(-q.t * 5 + q.roll + 3 * ex))))
      hopT = q.hopT
    }
  } catch { M = [1, 0, 0, 1, 0, 0] }
  // hopT is stamped with the rig frame's own clock, whose origin differs from this page's
  const now = (() => { try { return win?.performance.now() ?? performance.now() } catch { return performance.now() } })()
  const u = hopT >= 0 ? (now - hopT) / cfg.hop[1] : 1
  return { M, hopPx: u < 1 ? cfg.hop[0] * Math.sin(Math.PI * u) ** .85 : 0 }
}

function RigPiece({ pet, piece }: { pet: "dog" | "cat"; piece: Piece }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const hat = ref.current, host = hat?.parentElement, petEl = host?.parentElement
    if (!hat || !host || !petEl) return
    const cfg = RIG[pet], part = cfg[piece], [ox, oy] = PIECE_ORIGIN[piece], welcome = petEl.closest("#welcome")
    let raf = 0, visible = true
    const frame = () => {
      raf = 0
      const ifr = petEl.querySelector<HTMLIFrameElement>(cfg.frame)
      if (ifr && petEl.classList.contains(pet)) {
        const hr = host.getBoundingClientRect(), fr = ifr.getBoundingClientRect(), k = hr.width / (host.offsetWidth || 1) || 1
        const sx = fr.width / k / cfg.size[0], sy = fr.height / k / cfg.size[1]
        let win: RigWin | null = null
        try { win = ifr.contentWindow as RigWin } catch { win = null }
        const { M, hopPx } = rigPose(pet, piece, win, ifr.classList.contains("on"))
        const [rx, ry] = ap2(M, part.at as unknown as number[])
        const x = (fr.left - hr.left) / k + rx * sx, y = (fr.top - hr.top) / k + (ry - hopPx) * sy
        const angle = Math.atan2(M[1], M[0]) * 180 / Math.PI + part.tilt
        // The pet's crown sits just under the sticky header: at rest, shrink the hat (never below 72%)
        // rather than let its tip slide under the header. A hop may still briefly pass it, as the head does.
        const width = part.width * sx, room = (y + hopPx * sy) - ((welcome?.getBoundingClientRect().top ?? -1e4) - hr.top) / k - 4
        const scale = Math.hypot(M[0], M[1]) * (piece === "hat" ? Math.max(.72, Math.min(1, room / (width * HAT_RISE))) : 1)
        hat.style.width = `${width}px`
        hat.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${-ox * 100}%, ${-oy * 100}%) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(3)})`
        hat.style.visibility = "visible"
      } else hat.style.visibility = "hidden"
      if (visible && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame) }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick() })
    io.observe(petEl)
    document.addEventListener("visibilitychange", kick)
    kick()
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", kick) }
  }, [pet, piece])
  const art = piece === "hat" ? "santa-hat" : "scarf"
  return <span ref={ref} data-pet={pet} className={`${s.art} ${s.rigPiece} ${piece === "hat" ? s.rigHat : s.rigScarf}`} style={{ backgroundImage: `url(${ASSET(art)})`, aspectRatio: RATIO[art] }} />
}

/* ---------------------------------------------------------------- shop by pet */

function PetCardsDecor({ gifts, holly }: { gifts: boolean; holly: boolean }) {
  return (
    <AnchorAll target="#pets .pet-card" className={`${s.fill} ${s.round}`} render={(_, i) => <>
      <span className={s.cardPattern} />
      <Art name="snowflake-sky" className={s.cardFlake} style={{ top: "14%", left: i ? "52%" : "48%", width: 22 }} />
      <Art name="snowflake-sky" className={s.cardFlake} style={{ top: "70%", left: i ? "40%" : "44%", width: 14 }} />
      {holly && <span className={s.clip}><Art name="holly-corner" className={s.cardHolly} /></span>}
      {gifts && <span className={s.cardGifts}><Art name={i ? "gift-paw" : "gift-paw-orange"} className={s.cardGift} /><Art name="candy-cane" className={s.cardCane} /></span>}
      <Art name={i ? "ornament-fish" : "ornament-bone"} className={`${s.swing} ${s.cardOrnament}`} />
    </>} />
  )
}

/* ---------------------------------------------------------------- offers */

function GiftLid() {
  return (
    <svg className={s.ticketGift} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="7" y="18" width="26" height="19" rx="3" fill="#00025A" /><rect x="17.5" y="18" width="5" height="19" fill="#FF7B00" />
      <g className={s.lid}><rect x="5" y="12" width="30" height="7" rx="2.5" fill="#1B1F80" /><rect x="17.5" y="12" width="5" height="7" fill="#FF9A3D" />
        <path d="M20 12c-4-6-10-6-9-2 1 3 5 3 9 2zm0 0c4-6 10-6 9-2-1 3-5 3-9 2z" fill="#FF7B00" /></g>
      <g className={s.lidStars} fill="#FFB870"><circle cx="12" cy="6" r="1.6" /><circle cx="28" cy="5" r="1.3" /><circle cx="20" cy="2.5" r="1.4" /></g>
    </svg>
  )
}

function OffersDecor({ gifts }: { gifts: boolean }) {
  return <>
    <Anchor target="#offers .offers-panel" className={s.fill}>
      <span className={s.wrapH} /><span className={s.wrapV} />
      <Art name="ribbon-bow" className={s.offersBow} />
      <Snowfall count={8} seed={7} className={s.offersSnow} />
    </Anchor>
    {gifts && (
      <Anchor target="#offers > .wrap" className={s.fill} targetStyle={{ position: "relative" }}>
        <Art name="gift-stack" className={s.offersStack} />
        <Art name="bell" className={`${s.swing} ${s.offersBell}`} />
      </Anchor>
    )}
    <AnchorAll target="#offers li.ticket" className={s.fill} targetStyle={{ position: "relative" }} render={() => <>
      <span className={s.ticketStripe} />
      {gifts && <GiftLid />}
    </>} />
  </>
}

/* ---------------------------------------------------------------- day journey */

function JourneyDecor({ twinkle, lights }: { twinkle: boolean; lights: boolean }) {
  return <>
    <Anchor target="#morning" className={s.fill}>
      <Art name="holly-corner" className={s.morningCorner} />
      <span className={s.warmGlow} />
    </Anchor>
    <Anchor target="#lunch" className={s.fill}>
      <span className={s.lunchGifts}><Art name="gift-paw-orange" className={s.lunchGiftA} /><Art name="gift-paw" className={s.lunchGiftB} /></span>
      <Art name="ribbon-bow" className={s.lunchBow} />
    </Anchor>
    <Anchor target="#sunset" className={s.fill}>
      {lights && <LightString className={s.sunsetLights} twinkle={twinkle} />}
      <span className={s.sunsetSticker}>
        {/* The KUDLZ dog in a festive scarf, made from the existing character art. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/pets/dog-sit.webp" alt="" loading="lazy" decoding="async" className={s.stickerPet} />
        <Art name="scarf" className={s.stickerScarf} />
      </span>
      <PinnedHat img={`.${s.stickerPet}`} place={STICKER_HAT} />
    </Anchor>
  </>
}

/* ---------------------------------------------------------------- greenery + lights across the homepage */

/** A pine garland with a string of lights along it. */
function Festoon({ className, twinkle, lights }: { className?: string; twinkle: boolean; lights: boolean }) {
  return <span className={`${s.festoon} ${className ?? ""}`}>{lights && <LightString className={s.festoonLights} twinkle={twinkle} />}</span>
}
/** The holly-and-bauble swag, in a top corner (the artwork is drawn for the top-right; "left" mirrors it). */
const Holly = ({ side, className }: { side: "left" | "right"; className?: string }) =>
  <Art name="holly-corner" className={`${s.holly} ${side === "left" ? s.hollyL : s.hollyR} ${className ?? ""}`} />

/**
 * More green and more light. A pine garland strung with bulbs hangs on the seam between sections (like the
 * footer's), so it never sits on a heading: above shop-by-pet, the breakfast, lunch and celebrate chapters and
 * the help section. Holly swags go in the top corners that are free at every width; the left-hand ones only on
 * wide screens, where the gutter is clear of the chapter's time marker.
 */
function GreeneryDecor({ twinkle, lights }: { twinkle: boolean; lights: boolean }) {
  const rel = { position: "relative" } as const
  const seam = (holly?: "left" | "right" | "wide-left") => <>
    <Festoon className={s.seam} twinkle={twinkle} lights={lights} />
    {holly && <Holly side={holly === "right" ? "right" : "left"} className={holly === "wide-left" ? s.hollyWide : undefined} />}
  </>
  return <>
    <Anchor target="#pets" className={s.fill} targetStyle={rel}>{seam("right")}</Anchor>
    <Anchor target="#morning" className={s.fill}>{seam()}</Anchor>
    <Anchor target="#lunch" className={s.fill}>{seam("wide-left")}</Anchor>
    <Anchor target="#sunset" className={s.fill}><Holly side="left" className={`${s.hollyWide} ${s.hollyBelowLights}`} /></Anchor>
    <Anchor target="#dusk" className={s.fill} targetStyle={rel}>{seam("wide-left")}</Anchor>
    <Anchor target="#care" className={s.fill} targetStyle={rel}>{seam("right")}</Anchor>
  </>
}

/* ---------------------------------------------------------------- celebrate (Diwali → Christmas) */

/** "Make it snow": DayChapters dispatches kz:make-it-snow from its button. */
function SnowBurst({ mobile }: { mobile: boolean }) {
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const go = () => { setBurst((b) => b + 1); clearTimeout(timer); timer = setTimeout(() => setBurst(0), 4200) }
    window.addEventListener("kz:make-it-snow", go)
    return () => { window.removeEventListener("kz:make-it-snow", go); clearTimeout(timer) }
  }, [])
  return burst ? <span key={burst} className={s.snowBurst}><Snowfall count={mobile ? 26 : 44} seed={burst + 11} /></span> : null
}

function CelebrateDecor({ tree, gifts, hats, snow, mobile }: { tree: boolean; gifts: boolean; hats: boolean; snow: boolean; mobile: boolean }) {
  return <>
    <Anchor target="#dusk .festive" className={s.fill} targetStyle={{ position: "relative", isolation: "isolate" }}>
      <span className={s.starPattern} />
      {tree && <ChristmasTree className={s.festiveTree} />}
      {gifts && <span className={s.festiveGifts}><Art name="gift-stack" className={s.festiveStack} /></span>}
      {snow && <SnowBurst mobile={mobile} />}
    </Anchor>
    {hats && (
      <Anchor target="#dusk .festive-art" className={s.fill}>
        <PinnedHat img="img" place={PHOTO_DOG_HAT} />
        <PinnedHat img="img" place={PHOTO_CAT_HAT} />
      </Anchor>
    )}
  </>
}

/* ---------------------------------------------------------------- bedtime / karma */

function NightDecor({ lights, hats, gifts, twinkle, corner }: { lights: boolean; hats: boolean; gifts: boolean; twinkle: boolean; corner: boolean }) {
  return <>
    {lights && (
      <Anchor target="#night .night-scene" className={s.fill}>
        <LightString className={s.nightLights} dark twinkle={twinkle} />
        <Art name="star" className={`${s.swing} ${s.nightStar}`} />
      </Anchor>
    )}
    {/* The night dog's head is a scrolling sprite sheet, so the bedtime hat goes on the sleeping pet instead. */}
    {hats && <Anchor target="#night .sleepy" className={s.fill} targetStyle={{ position: "relative" }}><PinnedHat img=":scope > img" place={SLEEPY_HAT} /></Anchor>}
    {gifts && <AnchorAll target="#night .program.sq:not(.sleepy)" className={`${s.fill} ${s.round}`} targetStyle={{ position: "relative" }} render={(_, i) => <>
      <span className={s.progFlakes} />
      <Art name={i ? "star" : "snowflake"} className={`${s.swing} ${s.progOrn}`} />
      <span className={s.progScene}>{i
        ? <Art name="gift-stack" className={s.progStack} />
        : <><Art name="gift-paw-orange" className={s.progGift} /><Art name="gift-paw" className={s.progGiftSm} /><Art name="candy-cane" className={s.progCane} /></>}</span>
    </>} />}
    {corner && <Anchor target="#karma" className={s.fill} targetStyle={{ position: "relative" }}><Art name="holly-corner" className={s.karmaCorner} /></Anchor>}
  </>
}

/* ---------------------------------------------------------------- footer */

function FooterDecor({ twinkle, gifts }: { twinkle: boolean; gifts: boolean }) {
  const t = useHomeCopy()
  return (
    <Anchor target="footer" className={s.fill} readable>
      <span className={s.footerGarland} aria-hidden="true"><LightString className={s.footerLights} dark twinkle={twinkle} /></span>
      <span className={s.footerOrnaments} aria-hidden="true">
        <Art name="ornament-bauble" className={`${s.swing} ${s.fo1}`} />
        <Art name="star" className={`${s.swing} ${s.fo2}`} />
        <Art name="ornament-bone" className={`${s.swing} ${s.fo3}`} />
        <Art name="ornament-fish" className={`${s.swing} ${s.fo4}`} />
      </span>
      {gifts && <span className={s.footerGifts} aria-hidden="true"><Art name="gift-paw-orange" className={s.footerGiftA} /><Art name="gift-paw" className={s.footerGiftB} /></span>}
      <span className={s.footerGreeting}>{t("christmas.footer-greeting", "Merry Christmas from the KUDLZ pack")}</span>
    </Anchor>
  )
}
