"use client";
import Link from "next/link";
// The dog store (/dogs) and the cat store (/cats): one page per pet, opened from Dogs / Cats in the header.
// Aisles, a shortlist, life stages, shopping by occasion, breeds, the season's edits, brands and the care desk,
// with a sticky jump bar that follows the section being read.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { NAV, type PetKey } from "@/lib/content";
import { type P } from "@/lib/products";
import { brandName, inr, matches, pimg, short, stageOf, type Stage } from "@/lib/catalog";
import { categoryMegaMenu } from "@/lib/categoryMenu";
import { categoryColumnHref } from "@/lib/useNavLinks";
import { BREEDS } from "@/lib/needs";
import { brandSlug } from "@/lib/brandStats";
import { localize } from "@/lib/pageText";
import { GUIDE_DOCS, PHOTO, careGuideHref } from "@/lib/docs";
import { observeReveals } from "@/lib/motion";
import { useSite } from "@/lib/store";
import { Icon, ProductCard, Rail, ShimmerBits, ShimmerHi } from "@/components/ui";
import { ShopLink } from "@/components/Header";
import { PageFrame } from "@/components/DocPage";
import { Crumbs, useInner } from "@/components/ShopPages";
import {useStoreProducts} from "./useStoreProducts"
import { useMenuCategories, usePetPageCopy, usePetPageImage } from "@/lib/useSiteContent";

type Copy = {
  word: string; words: string; kick: string; head: [string, string]; lede: string; scene: string; pet: string; petW: number; petH: number;
  stageArt: Record<Stage, string>; stageTags: Record<Stage, string[]>; guide: string;
  occasions: { key: string; label: string; line: string; keys: string[] }[];
  edits: { img: string; alt: string; kick: string; title: string; line: string; path?: string[]; stage?: Stage }[];
  tip: string; other: string;
};
const COPY: Record<PetKey, Copy> = {
  dog: {
    word: "dog", words: "dogs", kick: "The dog store", head: ["Everything for a life well", "wagged"],
    lede: "Food, treats and festive wear for every breed and every stage, from a first-week puppy to a slow-walking senior.",
    scene: "/profile-design/scenes/dog-garden", pet: "/profile-design/pets/dog-wave.webp", petW: 804, petH: 1211,
    stageArt: { young: "/images/life-stages/dog-puppy.webp", adult: "/images/life-stages/dog-adult.webp", senior: "/images/life-stages/dog-senior.webp" },
    stageTags: { young: ["Growth food", "Soft training treats", "First grooming"], adult: ["Complete meals", "Dental chews", "Walk-day rewards"], senior: ["Lighter portions", "Softer textures", "Gentle grooming"] },
    guide: "/kudlz-care/how-to-choose-right-dog-food-age-breed-size",
    occasions: [
      { key: "meal", label: "Mealtime", line: "Wet and dry food for the bowl, every day.", keys: ["Dog Food", "Wet Food", "Dry Food"] },
      { key: "train", label: "Training rewards", line: "Small, meaty bites that keep a lesson going.", keys: ["Training Treats", "Jerky"] },
      { key: "chew", label: "Chew time", line: "Bones, sticks and dental chews for busy jaws.", keys: ["Bones", "Chews", "Sticks", "Dental"] },
      { key: "bath", label: "Bath day", line: "Shampoos, wipes and tick and flea care.", keys: ["Grooming", "Shampoo", "Wipes", "Tick &"] },
      { key: "festive", label: "Dress up", line: "Kurtas, lehengas and sherwanis cut for four legs.", keys: ["Ethnic Wear", "Kurtas", "Lehengas", "Sherwanis"] },
      { key: "summer", label: "Summer wear", line: "Light shirts and frocks for hot afternoons.", keys: ["Summer Wear", "Tshirts", "Frocks"] },
    ],
    edits: [
      { img: "/profile-design/photos/festive-pair.webp", alt: "A dog and a cat in matching festive jackets with marigold garlands", kick: "Seasonal", title: "Dressed for the celebrations", line: "Kurtas, sherwanis and lehengas for Diwali, weddings and every family photo in between.", path: ["Dogs Fashion"] },
      { img: "/profile-design/guides/pupAdult-sm.webp", alt: "A puppy, an adult dog and a senior dog sitting in a row", kick: "Starter shelf", title: "A puppy's first month", line: "Starter food, soft treats and the basics a new arrival needs.", stage: "young" },
      { img: "/profile-design/guides/happyBowl-sm.webp", alt: "A happy dog sitting beside a full steel bowl of kibble", kick: "The treat drawer", title: "Chews worth sitting for", line: "Jerky, sticks and dental bones for training days and good-dog moments.", path: ["Dog Treats & Chews"] },
    ],
    tip: "Change foods slowly. Mix a little more of the new food into the old one each day for a week. A sensitive stomach settles far better than it does with an overnight switch.",
    other: "cat",
  },
  cat: {
    word: "cat", words: "cats", kick: "The cat store", head: ["For cats with strong", "opinions"],
    lede: "Gravy they'll actually finish, treats worth waking up for and festive wear for the ones who allow it.",
    scene: "/profile-design/scenes/cat-room", pet: "/profile-design/pets/cat-wave.webp", petW: 735, petH: 1199,
    stageArt: { young: "/images/life-stages/cat-kitten.webp", adult: "/images/life-stages/cat-adult.webp", senior: "/images/life-stages/cat-senior.webp" },
    stageTags: { young: ["Kitten wet food", "Play and treats", "First grooming"], adult: ["Wet meals for water", "Creamy treats", "Coat care"], senior: ["Softer food", "More water", "Gentle brushing"] },
    guide: "/kudlz-care/best-cat-food-india-indoor-cats",
    occasions: [
      { key: "meal", label: "Mealtime", line: "Wet food in gravy and jelly, the way cats like it.", keys: ["Cat Food", "Wet Food"] },
      { key: "kitten", label: "Kitten corner", line: "Soft food made for small mouths and fast growth.", keys: ["Kitten"] },
      { key: "treat", label: "Treat time", line: "Creamy, lickable treats for a good mood on demand.", keys: ["Creamy", "Cat Treats"] },
      { key: "groom", label: "Groom and clean", line: "Shampoos, wipes, paw care and tick and flea care.", keys: ["Grooming", "Shampoo", "Wipes", "Tick &"] },
      { key: "dress", label: "Dress up", line: "T-shirts, kurtas and frocks for the photo-ready cat.", keys: ["Cats Fashion", "T-Shirts", "Kurtas", "Dresses"] },
    ],
    edits: [
      { img: "/profile-design/guides/catBowl-sm.webp", alt: "A grey tabby cat eating from its bowl", kick: "Gravy days", title: "Wet food they'll finish", line: "Tuna, chicken and mackerel in gravy and jelly, for picky eaters and cats who need more water.", path: ["Cat Food"] },
      { img: "/profile-design/guides/kittenPlay-sm.webp", alt: "A grey tabby leaping at a feather toy", kick: "Kitten corner", title: "The first few months", line: "Kitten food and soft treats for small, fast-growing bodies.", stage: "young" },
      { img: "/profile-design/photos/tabby-cat-navy.webp", alt: "A ginger tabby cat sitting against a navy backdrop", kick: "Dress-up days", title: "For the cat who allows it", line: "Light tees, kurtas and frocks for festivals and photos.", path: ["Cats Fashion"] },
    ],
    tip: "Most cats drink less than they need. A wet meal every day is one of the simplest things you can do for their kidneys and their urinary health.",
    other: "dog",
  },
};
const SECTIONS: [string, string][] = [["aisles", "Aisles"], ["shortlist", "Shortlist"], ["stages", "Life stage"], ["occasion", "By activities"], ["breeds", "Breeds"], ["edits", "Seasons"], ["brands", "Brands"], ["care", "Care desk"]];

export default function PetStorePage({ pet }: { pet: PetKey }) {
  return <PageFrame><Store pet={pet} /></PageFrame>;
}

function Store({ pet }: { pet: PetKey }) {
  const t = usePetPageCopy(pet)
  const img = usePetPageImage(pet)
  const { products: PRODUCTS, ready, categories } = useStoreProducts();
  const tree = useMenuCategories();
  useInner();
  const c = localize(COPY[pet], t, img, `pet-store.${pet}`), m = NAV.mega[pet];
  const all = useMemo(() => PRODUCTS.filter((p) => p.pet.includes(pet)), [pet, PRODUCTS]);
  // the aisles are Medusa's category tree, the same columns as the header's mega menu; an aisle with nothing in stock is left out
  const aisles = useMemo(() => {
    const menuPet = pet === "dog" ? "dogs" : "cats";
    const under = (handles: string[]) => all.filter((p) => categories.get(p.id)?.some((h) => handles.includes(h)));
    return (categoryMegaMenu(tree, menuPet) ?? []).map((col) => ({
      col: { title: col.category }, href: categoryColumnHref(col, menuPet),
      list: under([col.slug, ...col.items.map((i) => i.slug)]),
      subs: col.items.map((i) => ({ s: i.name, href: i.href ?? categoryColumnHref(col, menuPet), n: under([i.slug]).length })).filter((x) => x.n),
    })).filter((a) => a.list.length);
  }, [pet, tree, all, categories]);
  const brands = useMemo(() => [...new Set(all.map((p) => p.b).filter(Boolean))].map((b) => ({ b, n: all.filter((p) => p.b === b).length })).sort((x, y) => y.n - x.n), [all]);
  const [paused, setPaused] = useState(false);
  // sections that only mount once the catalogue arrives need their reveal too
  useEffect(() => { observeReveals(); }, [ready]);
  return (
    <main id="main" className={"doc ps ps-" + pet}>
      <Hero pet={pet} c={c} count={ready ? all.length : null} brands={brands.length} />
      <JumpBar pet={pet} ready={ready} />
      <div className="wrap">
        <section className="ps-sec" id="aisles" aria-labelledby="h-aisles">
          <SecHead n="01" kick={t("pet-store.shop-by-category", "Shop by category")} id="h-aisles" title={t("pet-store.the-aisles", "The aisles")} more={<ShopLink pet={pet} className="link">{t("pet-store.everything-for", "Everything for {pets}").replace("{pets}", c.words)} <Icon name="arrow" /></ShopLink>} />
          <div className="ps-aisles" data-reveal-stagger aria-busy={!ready}>{ready
            ? aisles.map(({ col, href, list, subs }) => <Aisle key={col.title} pet={pet} title={col.title} href={href} list={list} subs={subs} />)
            : [0, 1, 2, 3].map((i) => <article key={i} className="ps-aisle sq is-loading" aria-hidden="true"><span className="ps-fan" /><span className="ps-aisle-t"><b /><small /></span></article>)}</div>
        </section>
        <Shortlist pet={pet} aisles={aisles} />
        <section className="ps-sec" id="stages" aria-labelledby="h-stages">
          <SecHead n="03" kick={t("pet-store.shop-by-life-stage", "Shop by life stage")} id="h-stages" title={pet === "dog" ? t("pet-store.stages-title-dog", "From puppy to senior") : t("pet-store.stages-title-cat", "From kitten to senior")} line={t("pet-store.stages-line", "From their first wobbly steps to their favorite slow days. Start where your {pet} is.").replace("{pet}", c.word)} />
          <ol className="ps-stages" data-reveal-stagger>{m.stages.map((s) => {
            const n = all.filter((p) => stageOf(p) === s.key).length;
            return (
              <li className={"ps-stage sq st-" + s.key} key={s.key} data-reveal>
                <span className="ps-stage-art"><img src={c.stageArt[s.key]} {...dims(COPY[pet].stageArt[s.key])} alt={`${s.label} ${c.word}`} loading="lazy" /></span>
                <span className="ps-stage-step" aria-hidden="true"><i /></span>
                <small>{t(`pet-store.stage.${pet}.${s.key}.range`, s.range)}</small>
                <h3>{t(`pet-store.stage.${pet}.${s.key}`, s.label)}</h3>
                <ul className="ps-tags">{c.stageTags[s.key].map((t) => <li key={t}>{t}</li>)}</ul>
                {n ? null : <p className="ps-stage-note">{t("pet-store.no-senior-only-formula-in-stock", "No senior-only formula in stock yet. Everyday food in smaller portions works for most.")}</p>}
                <div className="ps-stage-foot">
                  {n ? <ShopLink pet={pet} stage={s.key} className="btn navy sm">{t("pet-store.shop-stage", "Shop {stage}").replace("{stage}", t(`pet-store.stage.${pet}.${s.key}`, s.label).toLowerCase())} <span className="n">{n}</span></ShopLink>
                    : <ShopLink pet={pet} className="btn navy sm">{t("pet-store.shop-everyday-picks", "Shop everyday picks")}</ShopLink>}
                  <a className="link" href={c.guide}>{t("pet-store.care-guide", "Care guide")} <Icon name="arrow" /></a>
                </div>
              </li>
            );
          })}</ol>
        </section>
        <Occasions pet={pet} c={c} all={all} />
        <section className="ps-sec" id="breeds" aria-labelledby="h-breeds">
          <SecHead n="05" kick={t("pet-store.shop-by-breed", "Shop by breed")} id="h-breeds" title={t("pet-store.every-breed-its-own-quirks", "Every breed, its own quirks")} line={t("pet-store.coats-that-tangle-noses-that-lead", "Coats that tangle, noses that lead the way, appetites that never end. Pick yours for a shelf that suits them.")} more={<Link className="link" href="/shop-by-need">{t("pet-store.all-breeds", "All breeds")} <Icon name="arrow" /></Link>} />
          <Rail>{BREEDS.filter((b) => b.pet === pet).map((b) => (
            <a className="breed-card ps-breed sq" href={`/shop-by-need/${b.slug}`} key={b.slug}>
              <span className="breed-size">{t(`pet-store.breeds.${b.slug}.size`, b.size)}</span><b>{t(`pet-store.breeds.${b.slug}.name`, b.name)}</b><span className="breed-line">{t(`pet-store.breeds.${b.slug}.line`, b.line)}</span>
            </a>
          ))}</Rail>
        </section>
        <section className="ps-sec" id="edits" aria-labelledby="h-edits">
          <SecHead n="06" kick={t("pet-store.a-little-inspiration", "A little inspiration")} id="h-edits" title={t("pet-store.this-season-s-edits", "This season's edits")} />
          <div className="ps-edits" data-reveal-stagger>{c.edits.map((e, i) => (
            <ShopLink key={e.title} pet={pet} path={e.path} stage={e.stage} className={"ps-edit sq" + (i ? "" : " big")}>
              <span className="ps-edit-img"><img src={e.img} alt={e.alt} width={800} height={600} loading="lazy" /></span>
              <span className="ps-edit-copy"><small>{e.kick}</small><b>{e.title}</b><span>{e.line}</span><span className="link">{t("pet-store.shop-the-edit", "Shop the edit")} <Icon name="arrow" /></span></span>
            </ShopLink>
          ))}</div>
        </section>
      </div>
      <section className="ps-brands" id="brands" aria-labelledby="h-brands">
        <div className="wrap row-head"><p className="ps-kick" id="h-brands">{t("pet-store.brands-in-the-pantry", "Brands in the pantry")}</p><span className="ps-brands-act"><button type="button" className="chip" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? t("pet-store.play", "Play") : t("pet-store.pause", "Pause")}</button><Link className="link" href="/shop-by-brand">{t("pet-store.all-brands", "All brands")} <Icon name="arrow" /></Link></span></div>
        <div className={"ps-marquee" + (paused ? " paused" : "")}>
          {[0, 1].map((k) => (
            <ul className="ps-track" key={k} aria-hidden={k ? true : undefined}>{[...brands, ...brands, ...brands].map((x, i) => (
              <li key={i} aria-hidden={i >= brands.length || undefined}><a href={`/shop-by-brand/${brandSlug(brandName(x.b))}`} tabIndex={k || i >= brands.length ? -1 : undefined}>{brandName(x.b)}</a><Icon name="paw" /></li>
            ))}</ul>
          ))}
        </div>
      </section>
      <CareDesk pet={pet} c={c} />
      <div className="wrap">
        <a className="ps-other sq" href={`/${c.other}s`} data-reveal>
          <span><small>{c.other === "cat" ? t("pet-store.other-cat-ask", "Shopping for a cat too?") : t("pet-store.other-dog-ask", "Shopping for a dog too?")}</small><b>{c.other === "cat" ? t("pet-store.other-cat-visit", "Visit the cat store") : t("pet-store.other-dog-visit", "Visit the dog store")}</b><span className="link">{c.other === "cat" ? t("pet-store.other-cat-line", "Gravy, creamy treats and kitten food") : t("pet-store.other-dog-line", "Food, chews and festive wear")} <Icon name="arrow" /></span></span>
          <img src={c.other === "cat" ? img("pet-store.cat.pet", COPY.cat.pet) : img("pet-store.dog.pet", COPY.dog.pet)} {...dims(COPY[c.other as PetKey].pet)} alt="" loading="lazy" />
        </a>
      </div>
    </main>
  );
}

const SIZE: Record<string, [number, number]> = { "/images/life-stages/dog-puppy.webp": [621, 718], "/images/life-stages/dog-adult.webp": [630, 718], "/images/life-stages/dog-senior.webp": [627, 718], "/images/life-stages/cat-kitten.webp": [690, 724], "/images/life-stages/cat-adult.webp": [690, 724], "/images/life-stages/cat-senior.webp": [690, 724], "/profile-design/pets/dog-happy.webp": [369, 574], "/profile-design/pets/dog-sit.webp": [760, 1071], "/profile-design/pets/dog-curled.webp": [329, 369], "/profile-design/pets/cat-grin.webp": [760, 1214], "/profile-design/pets/cat-sit.webp": [760, 1214], "/profile-design/pets/cat-reading.webp": [640, 410], "/profile-design/pets/dog-reading.webp": [640, 605], "/profile-design/pets/dog-wave.webp": [804, 1211], "/profile-design/pets/cat-wave.webp": [735, 1199] };
const dims = (src: string) => ({ width: SIZE[src]?.[0], height: SIZE[src]?.[1] });

function SecHead({ n, kick, id, title, line, more }: { n: string; kick: string; id: string; title: string; line?: string; more?: React.ReactNode }) {
  return (
    <div className="ps-head" data-reveal>
      <div><p className="ps-kick">{n} · {kick}</p><h2 id={id}>{title}</h2>{line ? <p className="ps-line">{line}</p> : null}</div>
      {more}
    </div>
  );
}

// ---------- hero: the painted scene, the pet waving from its spot, and the switch between the two stores
function Hero({ pet, c, count, brands }: { pet: PetKey; c: Copy; count: number | null; brands: number }) {
  const t = usePetPageCopy(pet)
  const img = usePetPageImage(pet)
  // the scene behind the pet: Strapi's picture, else the built-in one with its small variant for phones
  const scene = pet === "dog" ? img("pet-store.dog.scene", "/profile-design/scenes/dog-garden.webp") : img("pet-store.cat.scene", "/profile-design/scenes/cat-room.webp")
  const stage = useRef<HTMLDivElement>(null);
  const { fine, reduce } = useSite();
  // the pet leans a few degrees toward the pointer; the spring curve gives the settle its bounce
  useEffect(() => {
    const el = stage.current;
    if (!el || !fine || reduce) return;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty("--lean", (((e.clientX - r.left) / r.width - 0.72) * 9).toFixed(2) + "deg"); };
    const out = () => el.style.setProperty("--lean", "0deg");
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", out);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", out); };
  }, [fine, reduce]);
  return (
    <header className="ps-hero wrap">
      <div className="ps-top">
        <Crumbs items={[[t("pet-store.home", "Home"), "/"], [pet === "dog" ? t("pet-store.dogs", "Dogs") : t("pet-store.cats", "Cats")]]} />
        <nav className="ps-switch" aria-label={t("pet-store.choose-a-store", "Choose a store")}>
          {(["dog", "cat"] as const).map((k) => <a key={k} href={`/${k}s`} aria-current={k === pet ? "page" : undefined}><i className={`pet-mono ${k}`} aria-hidden="true" />{k === "dog" ? t("pet-store.dogs", "Dogs") : t("pet-store.cats", "Cats")}</a>)}
        </nav>
      </div>
      <div className="ps-scene sq" ref={stage}>
        {/* the art layer is sized by its width, so the pet stays on its painted shadow at every size */}
        <div className="ps-art">
          <img className="ps-bg" src={scene} srcSet={scene === c.scene + ".webp" ? `${c.scene}-sm.webp 900w, ${c.scene}.webp 1672w` : undefined} sizes="(max-width: 900px) 100vw, 1600px" width={1672} height={941} alt="" fetchPriority="high" />
          <img className="ps-pet" src={c.pet} width={c.petW} height={c.petH} alt={`The KUDLZ ${c.word} waving hello`} />
        </div>
        <div className="ps-copy">
          <p className="ps-kick">{c.kick}</p>
          <h1>{c.head[0]} <em>{pet === "dog" ? t("pet-store.dog.head-word", "wagged") : t("pet-store.cat.head-word", "opinions")}</em></h1>
          <p className="ps-lede">{c.lede}</p>
          <div className="ps-btns">
            <ShopLink pet={pet} className="btn buy shim lg"><ShimmerBits />{t("pet-store.shop-all", "Shop all {pet} products").replace("{pet}", pet === "dog" ? t("pet-store.dog.word", "dog") : t("pet-store.cat.word", "cat"))} <Icon name="arrow" /><ShimmerHi /></ShopLink>
            <a className="btn white lg" href="#breeds"><Icon name="paw" />{t("pet-store.find-your-breed", "Find your breed")}</a>
          </div>
          <ul className="ps-facts" aria-label={t("pet-store.this-store-at-a-glance", "This store at a glance")}>
            {count === null ? null : <><li><b>{count}</b> {t("pet-store.products", "products")}</li><li><b>{brands}</b> {t("pet-store.brands", "brands")}</li></>}<li><Icon name="truck" />{t("pet-store.delivered-across-india", "Delivered across India")}</li>
          </ul>
        </div>
      </div>
    </header>
  );
}

// ---------- the sticky jump bar: a pill glides to the section in view
function JumpBar({ pet, ready }: { pet: PetKey; ready: boolean }) {
  const t = usePetPageCopy(pet)
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(SECTIONS[0][0]);
  // Shortlist and the activities only render once products load, and not at all when nothing fits; their links show only when the section is there.
  const [present, setPresent] = useState<string[] | null>(null);
  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (ready) setPresent(els.map((el) => el.id));
    // The section sitting just under the jump bar, which is where a tap lands it; a looser line made short sections (Brands) lose to the one below.
    const pick = () => { const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hh")) || 166; const line = hh + 56 + 24; let cur = SECTIONS[0][0]; for (const el of els) if (el.getBoundingClientRect().top <= line) cur = el.id; setOn(cur); };
    let t = 0; const onScroll = () => { if (!t) t = requestAnimationFrame(() => { t = 0; pick(); }); };
    pick(); addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [ready]);
  useLayoutEffect(() => {
    const nav = ref.current, a = nav?.querySelector<HTMLElement>(`a[href="#${on}"]`), pill = nav?.querySelector<HTMLElement>(".ps-pill");
    if (!nav || !a || !pill) return;
    pill.style.width = a.offsetWidth + "px"; pill.style.transform = `translateX(${a.offsetLeft}px)`;
    const row = a.parentElement!; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: a.offsetLeft - row.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
  }, [on, present]);
  return (
    <nav className="ps-jump" aria-label={t("pet-store.on-this-page", "On this page")} ref={ref}>
      <div className="wrap"><div className="ps-jump-row"><i className="ps-pill" aria-hidden="true" />
        {SECTIONS.filter(([id]) => !present || present.includes(id)).map(([id, l]) => <a key={id} href={"#" + id} aria-current={on === id ? "true" : undefined} onClick={(e) => { if (!document.getElementById(id)) e.preventDefault(); }}>{t(`pet-store.jump.${id}`, l)}</a>)}
      </div></div>
    </nav>
  );
}

// ---------- an aisle: three packs fanned out (they spread on hover), the count and its sub-shelves
function Aisle({ pet, title, href, list, subs }: { pet: PetKey; title: string; href: string; list: P[]; subs: { s: string; href: string; n: number }[] }) {
  const t = usePetPageCopy(pet)
  return (
    <article className="ps-aisle sq" data-reveal>
      <Link href={href} className="ps-aisle-main">
        <span className="ps-fan" aria-hidden="true">{list.slice(0, 3).map((p, i) => <img key={p.id} src={pimg(p.img, 256)} width={200} height={250} alt="" loading="lazy" style={{ "--i": i - 1 } as CSSProperties} />)}</span>
        <span className="ps-aisle-t"><b>{title}</b><small>{list.length} {t("pet-store.products", "products")}</small></span>
        <Icon name="arrow" className="ico ps-go" />
      </Link>
      {subs.length > 1 ? <ul className="ps-subs">{subs.map((x) => <li key={x.s}><Link href={x.href}>{x.s}</Link></li>)}</ul> : null}
    </article>
  );
}

// ---------- the shortlist: one good pick from every aisle; the big card follows the row you point at
function Shortlist({ pet, aisles }: { pet: PetKey; aisles: { col: { title: string }; list: P[] }[] }) {
  const t = usePetPageCopy(pet)
  const allAisles = t("pet-store.all-aisles", "All aisles") // read before the tab map, which names its tab t
  const { cart, add, wish, toggleWish } = useSite();
  const tabs = ["All", ...aisles.map((a) => a.col.title)];
  const [tab, setTab] = useState("All");
  const [at, setAt] = useState(0);
  const list = useMemo(() => {
    if (tab !== "All") return aisles.find((a) => a.col.title === tab)!.list.slice(0, 6);
    const out: P[] = []; // round robin across the aisles, so "All" really is a mix
    // A product can sit in more than one aisle; take it once, and keep walking deeper so "All" still fills.
    const deepest = Math.max(0, ...aisles.map((a) => a.list.length));
    for (let i = 0; out.length < 6 && i < deepest; i++) for (const a of aisles) { const p = a.list[i]; if (p && out.length < 6 && !out.some((q) => q.id === p.id)) out.push(p); }
    return out;
  }, [tab, aisles]);
  const f = list[Math.min(at, list.length - 1)];
  if (!f) return null;
  const off = (p: P) => (p.m > p.p ? Math.round((1 - p.p / p.m) * 100) : 0);
  return (
    <section className="ps-sec" id="shortlist" aria-labelledby="h-short">
      <SecHead n="02" kick={t("pet-store.start-here", "Start here")} id="h-short" title={t("pet-store.the-shortlist", "The shortlist")} line={t("pet-store.a-good-place-to-start-the", "A good place to start: the first pick from every aisle, side by side.")} />
      <div className="chips ps-tabs" role="group" aria-label={t("pet-store.shortlist-aisle", "Shortlist aisle")}>{tabs.map((t) => <button key={t} className="chip" aria-pressed={tab === t} onClick={() => { setTab(t); setAt(0); }}>{t === "All" ? allAisles : t.replace(/^(Dogs?|Cats?) /, "")}</button>)}</div>
      <div className="ps-short" data-reveal>
        <article className="ps-feat sq">
          {off(f) ? <span className="ps-feat-off">{off(f)}% off</span> : null}
          <a className="ps-feat-img" href={`/product/${f.id}`} tabIndex={-1}><img key={f.id} src={pimg(f.img, 640)} width={640} height={640} alt={f.t} /></a>
          <p className="ps-feat-brand">{brandName(f.b)}</p>
          <h3><a href={`/product/${f.id}`}>{short(f)}</a></h3>
          <div className="ps-feat-foot">
            <span className="price">{inr(f.p)}{off(f) ? <s>{inr(f.m)}</s> : null}</span>
            <button className="icon-btn" aria-pressed={wish.includes(f.id)} aria-label={`Save ${f.t}`} onClick={() => toggleWish(f.id)}><Icon name="heart" /></button>
            <button className="btn buy sm" onClick={(e) => add(f.id, e.currentTarget)}><Icon name="bag" />{cart[f.id] ? `${t("pet-store.in-bag", "In bag")} · ${cart[f.id]}` : t("pet-store.add", "Add")}</button>
          </div>
        </article>
        <ol className="ps-rows">{list.map((p, i) => (
          <li key={p.id} className={i === at ? "on" : ""} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
            <img src={pimg(p.img, 128)} width={56} height={56} alt="" loading="lazy" />
            <a className="ps-row-t" href={`/product/${p.id}`}><small>{brandName(p.b)}</small>{short(p)}</a>
            <span className="price">{inr(p.p)}{off(p) ? <s>{inr(p.m)}</s> : null}</span>
            <button className="ps-row-add" aria-label={`Add ${p.t} to bag`} onClick={(e) => add(p.id, e.currentTarget)}>{cart[p.id] ? <b>{cart[p.id]}</b> : <Icon name="plus" />}</button>
          </li>
        ))}</ol>
      </div>
    </section>
  );
}

// ---------- shop by occasion: what are you shopping for today, with an age filter
function Occasions({ pet, c, all }: { pet: PetKey; c: Copy; all: P[] }) {
  const t = usePetPageCopy(pet)
  const counted = useMemo(() => c.occasions.map((o) => ({ ...o, list: all.filter((p) => matches(p, o.keys)) })).filter((o) => o.list.length), [c, all]);
  const [k, setK] = useState(counted[0]?.key ?? "");
  const [age, setAge] = useState<Stage | "any">("any");
  const [n, setN] = useState(8);
  const o = counted.find((x) => x.key === k) ?? counted[0];
  const list = (o?.list ?? []).filter((p) => age === "any" || stageOf(p) === age);
  const ages = NAV.mega[pet].stages;
  useEffect(() => { observeReveals(); }, [o, age, n]);
  if (!o) return null;
  return (
    <section className="ps-sec ps-occ" id="occasion" aria-labelledby="h-occ">
      <SecHead n="04" kick={t("pet-store.shop-by-occasion", "Shop by activities")} id="h-occ" title={t("pet-store.occasions-title", "What is your {pet} up to today?").replace("{pet}", c.word)} />
      <div className="ps-occ-pick">
        <div className="chips" role="group" aria-label="Occasion">{counted.map((x) => <button key={x.key} className="chip" aria-pressed={k === x.key} onClick={() => { setK(x.key); setN(8); }}>{x.label} <span className="n">{x.list.length}</span></button>)}</div>
        <div className="chips ps-ages" role="group" aria-label="Age">{([["any", t("pet-store.any-age", "Any age")], ...ages.map((s) => [s.key, t(`pet-store.stage.${pet}.${s.key}`, s.label)])] as [Stage | "any", string][]).map(([v, l]) => <button key={v} className="chip" aria-pressed={age === v} onClick={() => setAge(v)}>{l}</button>)}</div>
      </div>
      <p className="ps-occ-line" key={o.key}><b>{o.label}.</b> {o.line} <span>{list.length} {list.length === 1 ? t("pet-store.match", "match") : t("pet-store.matches", "matches")}</span></p>
      {list.length ? <div className="grid-cards ps-grid">{list.slice(0, n).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <div className="ps-empty sq"><img src={c.stageArt.young} {...dims(COPY[pet].stageArt.young)} alt="" loading="lazy" /><p>{t("pet-store.nothing-for-that-age-here-yet", "Nothing for that age here yet.")}</p><button className="btn white sm" onClick={() => setAge("any")}>{t("pet-store.show-every-age", "Show every age")}</button></div>}
      {list.length > n ? <div className="ps-more"><button className="btn ghost" onClick={() => setN(n + 8)}>{t("pet-store.show-more", "Show {n} more").replace("{n}", String(Math.min(8, list.length - n)))}</button></div> : null}
    </section>
  );
}

// ---------- the care desk: one tip worth knowing and the guides that go with it
function CareDesk({ pet, c }: { pet: PetKey; c: Copy }) {
  const t = usePetPageCopy(pet)
  const img = usePetPageImage(pet)
  const guides = GUIDE_DOCS.filter((g) => g.pet === pet).concat(GUIDE_DOCS.filter((g) => !g.pet)).slice(0, 3);
  return (
    <section className="ps-care" id="care" aria-labelledby="h-care">
      <div className="wrap">
        <SecHead n="07" kick={t("pet-store.the-care-desk", "The care desk")} id="h-care" title={t("pet-store.read-before-you-shop", "Read before you shop")} />
        <div className="ps-care-grid">
          <figure className="ps-tip sq" data-reveal>
            <blockquote>{c.tip}</blockquote>
            <figcaption><img src={img("pet-store.img-dog-head", "/profile-design/pets/dog-head.webp")} width={46} height={46} alt="" loading="lazy" /><span><b>{t("pet-store.the-kudlz-care-team", "The Kudlz Care team")}</b><small>{t("pet-store.kudlz-care", "KUDLZ Care")}</small></span></figcaption>
            <Link className="btn buy" href="/kudlz-care">{t("pet-store.visit-kudlz-care", "Visit KUDLZ Care")} <Icon name="arrow" /></Link>
            <img className="ps-tip-art" src={pet === "cat" ? img("pet-store.cat.reading", "/profile-design/pets/cat-reading.webp") : img("pet-store.dog.reading", "/profile-design/pets/dog-reading.webp")} {...dims(pet === "cat" ? "/profile-design/pets/cat-reading.webp" : "/profile-design/pets/dog-reading.webp")} alt="" loading="lazy" />
          </figure>
          <ol className="ps-guides" data-reveal-stagger>{guides.map((g) => {
            const ph = PHOTO[g.hero as keyof typeof PHOTO];
            return (
              <li key={g.slug} data-reveal><a className="sq" href={careGuideHref(g.slug)}>
                <span><small>{t(`pet-store.guide.${g.slug}.tag`, g.tag ?? "")} · {g.min} {t("pet-store.min-read", "min read")}</small><b>{t(`pet-store.guide.${g.slug}.title`, g.title)}</b></span>
                {ph ? <img src={img(`pet-store.guide.${g.slug}.thumb`, ph[0].replace(".webp", "-sm.webp"))} width={86} height={86} alt="" loading="lazy" /> : null}
              </a></li>
            );
          })}</ol>
        </div>
      </div>
    </section>
  );
}
