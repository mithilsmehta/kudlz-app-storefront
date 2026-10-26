"use client";
// Header: dev.kudlz.pet's layout in the demo's colours. Dogs ⌄ / Cats ⌄ open the mega menus;
// every link in them opens the products panel.
import { openTeddy } from "@/components/zip-reference/lib/teddy";
import { Fragment, useEffect, useRef, useState } from "react";
import { NAV, ANNOUNCE, FAQS, FOOTER, type PetKey } from "@/components/zip-reference/lib/content";
import { PRODUCTS } from "@/components/zip-reference/lib/products";
import { brandName, inr, short, type Stage, pimg } from "@/components/zip-reference/lib/catalog";
import { useSite } from "@/components/zip-reference/lib/store";
import { Art, BreedIcon, Icon, Seg } from "./ui";

export default function Header() {
  const { cart, wish, setCartOpen, setWishOpen, toast, vision, setVision, fine, openShop, me } = useSite();
  const [mega, setMega] = useState<PetKey | null>(null);
  const [menu, setMenu] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); }, c = () => setMenu(false); addEventListener("keydown", k); addEventListener("scroll", c, { passive: true }); return () => { removeEventListener("keydown", k); removeEventListener("scroll", c); }; }, []);
  const megaT = useRef(0);
  const hoveredAt = useRef(0);
  const headRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const n = Object.values(cart).reduce((a, b) => a + b, 0);

  // the header is fixed; the page keeps a constant top gap so compacting it never shifts content
  useEffect(() => {
    const measure = () => { const h = headRef.current; if (h && !h.classList.contains("compact")) document.documentElement.style.setProperty("--hh", h.offsetHeight + "px"); };
    measure();
    document.fonts?.ready.then(measure);
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, []);

  // mega menu: hover opens on desktop, tap toggles; Escape, scrim or any link closes
  const openMega = (pet: PetKey | null) => { setMega(pet); document.documentElement.classList.toggle("mega-open", !!pet); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") openMega(null); };
    const scroll = () => { if (!fine && scrollY > 40) openMega(null); };
    addEventListener("keydown", key);
    addEventListener("scroll", scroll, { passive: true });
    return () => { removeEventListener("keydown", key); removeEventListener("scroll", scroll); };
  }, [fine]);
  const leave = () => { clearTimeout(megaT.current); megaT.current = window.setTimeout(() => openMega(null), 200); };
  const enter = () => { if (mega) clearTimeout(megaT.current); };

  // pill that glides between hovered tabs
  useEffect(() => {
    const root = tabsRef.current!;
    const pill = root.querySelector<HTMLElement>(".slide")!;
    let hideT = 0;
    const go = (e: Event) => {
      const el = (e.target as Element).closest<HTMLElement>(".cat-tab");
      if (!el) return;
      clearTimeout(hideT);
      pill.style.width = el.offsetWidth + "px";
      pill.style.transform = `translateX(${el.offsetLeft}px)`;
      pill.classList.add("on");
    };
    const out = () => { hideT = window.setTimeout(() => pill.classList.remove("on"), 200); };
    root.addEventListener("mouseover", go);
    root.addEventListener("focusin", go);
    root.addEventListener("mouseleave", out);
    return () => { root.removeEventListener("mouseover", go); root.removeEventListener("focusin", go); root.removeEventListener("mouseleave", out); };
  }, []);

  const tabs = NAV.tabs.filter((t) => !["Offers", "Order again", "FAQs"].includes(t.label));
  return (
    <header className="site" id="site-header" ref={headRef}>
      <div className="announce"><div className="wrap"><span>{ANNOUNCE.text.split("Charwaha").map((x, i) => (i ? <Fragment key={i}><b>Charwaha</b>{x}</Fragment> : x))}</span><a href={ANNOUNCE.href} target="_blank" rel="noopener">{ANNOUNCE.link} <Icon name="arrow" /></a></div></div>
      <div className="bar">
        <div className="wrap bar-row">
          <a className="logo" href="#hero" aria-label="KUDLZ home"><img src="/zip-reference/kudlz-logo.svg" alt="KUDLZ" width={132} height={30} /><small>Kuddle . Love . Delivered .</small></a>
          <LocPicker />
          <Search />
          <div className="actions">
            <a className="icon-btn hide-s" href="/profile" aria-label="My Pet" title="My Pet"><Icon name="user" /></a>
            <button className="icon-btn" aria-label={`Saved items (${wish.length})`} title="Saved" onClick={() => setWishOpen(true)}><Icon name="heart" /><span className={"count" + (wish.length ? " on" : "")}>{wish.length}</span></button>
            <button className="cart-pill" aria-label="Open bag" data-cart-target onClick={() => setCartOpen(true)}><Icon name="bag" /><span className={"count" + (n ? " on" : "")}>{n}</span></button>
            <button className="icon-btn burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="phone-menu" onClick={(e) => { document.documentElement.style.setProperty("--menu-top", e.currentTarget.getBoundingClientRect().bottom + 6 + "px"); setMenu(!menu); }}><Icon name={menu ? "x" : "menu"} /></button>
          </div>
        </div>
      </div>
      <nav className="cats" aria-label="Shop" onMouseLeave={leave} onMouseEnter={enter}>
        <div className="wrap cats-row">
          <div className="tabs" ref={tabsRef}>
            <i className="slide" aria-hidden="true" />
            {tabs.map((t) =>
              t.mega ? (
                // the label opens the store page (/dogs, /cats); hovering it, or the caret, opens the mega menu
                <span key={t.label} className="cat-tab has-mega"
                  onMouseEnter={() => { if (!fine) return; clearTimeout(megaT.current); if (mega !== t.mega) hoveredAt.current = performance.now(); megaT.current = window.setTimeout(() => openMega(t.mega!), mega ? 0 : 90); }}>
                  <a href={t.href}>{t.label}</a>
                  <button type="button" className="cat-caret" aria-label={`More in ${t.label}`} aria-expanded={mega === t.mega} aria-controls={`mega-${t.mega}`}
                    onClick={() => { if (mega === t.mega && performance.now() - hoveredAt.current < 600) return; openMega(mega === t.mega ? null : t.mega!); }}>
                    <Icon name="caret" className="ico caret" />
                  </button>
                </span>
              ) : (
                <a key={t.label} className="cat-tab" href={t.href} onMouseEnter={() => { clearTimeout(megaT.current); openMega(null); }}>{t.label}</a>
              ),
            )}
            <a className="cat-tab cat-offers" href="#offers">Offers</a>
          </div>
          <div className="cats-right">
            <div className="vision" role="group" aria-label="See it like a pet"><Icon name="eye" /><span className="hide-m">See it like a</span>
              <Seg value={vision} onChange={setVision} options={(["dog", "cat", "parent"] as const).map((v) => ({ v, label: <>{v === "parent" ? <Icon name="user" /> : <i className={`pet-mono ${v}`} aria-hidden="true" />}{v[0].toUpperCase() + v.slice(1)}</> }))} />
            </div>
            <a className="offers-pill" href="#offers">Offers</a>
          </div>
        </div>
      </nav>
      <div className={"menu-scrim" + (menu ? " open" : "")} onClick={() => setMenu(false)} />
      <nav id="phone-menu" className={"menu-sheet" + (menu ? " open" : "")} aria-label="Menu" aria-hidden={!menu} onClick={() => setMenu(false)}>
        <a href="#hero" tabIndex={menu ? 0 : -1}><Icon name="home" />Home</a>
        <a href="/dogs" tabIndex={menu ? 0 : -1}><Icon name="dog" />Dog store</a>
        <a href="/cats" tabIndex={menu ? 0 : -1}><Icon name="cat" />Cat store</a>
        <a href="#shop" tabIndex={menu ? 0 : -1} onClick={(e) => { e.preventDefault(); openShop({ pet: me.species }); }}><Icon name="grid" />All products</a>
        <a href="#offers" tabIndex={menu ? 0 : -1}><Icon name="percent" />Offers</a>
        <a href="#lunch" tabIndex={menu ? 0 : -1}><Icon name="stetho" />Kudlz &amp; Care</a>
        <a href="/profile" tabIndex={menu ? 0 : -1}><Icon name="user" />My Pet</a>
        <button type="button" tabIndex={menu ? 0 : -1} onClick={() => openTeddy()}><Icon name="chat" />Ask Teddy</button>
      </nav>
      <div id="megas" onMouseLeave={leave} onMouseEnter={enter} onClick={(e) => { if ((e.target as Element).closest("a")) openMega(null); }}>
        <Mega pet="dog" open={mega === "dog"} />
        <Mega pet="cat" open={mega === "cat"} />
      </div>
      <div className={"mega-scrim" + (mega ? " open" : "")} onClick={() => openMega(null)} />
    </header>
  );
}

// A link that opens the products panel with a filter.
export function ShopLink({ pet, path = [], stage, brand, q, className, children }: { pet: PetKey; path?: string[]; stage?: Stage; brand?: string; q?: string; className?: string; children: React.ReactNode }) {
  const { openShop } = useSite();
  return <a className={className} href="#shop" onClick={(e) => { e.preventDefault(); openShop({ pet, path, stage: stage ?? null, brand: brand ?? null, q: q ?? null }); }}>{children}</a>;
}

function Mega({ pet, open }: { pet: PetKey; open: boolean }) {
  const m = NAV.mega[pet];
  return (
    <div className={"mega" + (open ? " open" : "")} id={`mega-${pet}`} role="region" aria-label={m.title}>
      <div className="wrap mega-grid">
        <div className="mega-left">
          <a href={`/${pet}s`} className="promo-card sq"><span className="eyebrow">{m.eyebrow}</span><h4>{m.title}</h4><span className="link">Visit the store <Icon name="arrow" /></span><img className="promo-art" src={pet === "dog" ? "/zip-reference/pets/dog-happy.webp" : "/zip-reference/pets/cat-grin.webp"} alt="" loading="lazy" /></a>
          <h5>By life stage</h5>
          <ul className="stage-list">{m.stages.map((s) => <li key={s.key}><ShopLink pet={pet} stage={s.key}><span>{s.label}<small>{s.range}</small></span><Icon name="arrow" /></ShopLink></li>)}</ul>
          <h5>Popular brands</h5>
          <div className="brand-pills">{m.brands.map((b) => <ShopLink key={b} pet={pet} brand={b}>{brandName(b)}</ShopLink>)}</div>
        </div>
        <div className="mega-mid">
          <h5>Shop by category</h5>
          <div className="mega-cols">{m.columns.map((c) => (
            <div className="mcol" key={c.title}><h6><ShopLink pet={pet} path={[c.title]}>{c.title}</ShopLink></h6><ul>{c.items.map((s) => <li key={s}><ShopLink pet={pet} path={[c.title, s]}>{s}</ShopLink></li>)}</ul></div>
          ))}</div>
          <div className="breeds-row"><div className="row-head"><h5>Shop by breed</h5><ShopLink pet={pet} className="link">All breeds</ShopLink></div>
            <div className="breeds">{m.breeds.map((b) => <ShopLink key={b.name} pet={pet} q={`Picks for ${b.name}s`} className="breed"><BreedIcon name={b.name} className="av sq" />{b.name.replace(" Retriever", "\nRetriever").replace("German ", "German\n")}</ShopLink>)}</div>
          </div>
        </div>
        <div className="mega-right">
          <a className="season-card sq" href="#dusk"><span className="season-art"><img src="/zip-reference/photos/festive-pair.webp" alt="" loading="lazy" /></span><div><small>Seasonal</small><h4>{m.season.title}</h4><span className="link">Explore <Icon name="arrow" /></span></div></a>
          <a className="offer-mini sq" href="#offers"><span className="pct">2%</span><span><b>{m.offer}</b><small>Copy the code at checkout</small></span></a>
        </div>
      </div>
    </div>
  );
}

function Search() {
  const { openShop, focusFaq } = useSite();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hl, setHl] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const click = (e: MouseEvent) => { if (!(e.target as Element).closest(".search")) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? "")) { e.preventDefault(); input.current?.focus(); } };
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, []);
  const cats = (["dog", "cat"] as PetKey[]).flatMap((pet) => NAV.mega[pet].columns.flatMap((c) => [{ label: c.title, pet, path: [c.title], parent: "" }, ...c.items.map((s) => ({ label: s, pet, path: [c.title, s], parent: c.title }))]));
  const term = q.trim().toLowerCase();
  const ws = term.split(/\s+/);
  const hit = (s: string) => ws.every((w) => s.toLowerCase().includes(w));
  const cs = term ? cats.filter((c) => hit(c.label + " " + c.parent + " " + c.pet + "s")).slice(0, 4) : [];
  const prods = term ? PRODUCTS.filter((p) => hit(p.t + " " + p.b + " " + p.c.join(" "))).slice(0, 5) : [];
  const faqs = term ? FAQS.filter((f) => hit(f.q + " " + f.a)).slice(0, 3) : [];
  const keyNav = (e: React.KeyboardEvent) => {
    const rows = box.current ? Array.from(box.current.querySelectorAll<HTMLElement>("a, button.s-row")) : [];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const i = (hl + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
      setHl(i);
      rows[i]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); (rows[hl] ?? rows[0])?.click(); }
    else if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
  };
  let row = -1;
  const cls = () => (++row === hl ? "hl" : undefined);
  return (
    <div className="search" role="search">
      <label className="sr" htmlFor="q">Find products, brands and helpful answers</label>
      <input id="q" ref={input} type="search" autoComplete="off" placeholder="Search for food, toys, treats..." value={q} onChange={(e) => { setQ(e.target.value); setHl(-1); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={keyNav} />
      <kbd>/</kbd>
      <div className={"suggest" + (open ? " open" : "")} role="listbox" ref={box}>
        {!term ? (
          <><h6>Popular right now</h6>{["Wet food", "Jerky treats", "Kurtas", "Tick & flea", "Kitten food"].map((s) => <button key={s} className={"s-row " + (cls() ?? "")} onClick={() => { setQ(s); input.current?.focus(); }}><Icon name="search" />{s}</button>)}</>
        ) : cs.length + prods.length + faqs.length === 0 ? (
          <p className="s-empty">No match for “{q}”. Try “wet food”, a brand like JerHigh, or ask in the FAQs.</p>
        ) : (
          <>
            {cs.length ? <><h6>Categories</h6>{cs.map((c) => <a key={c.pet + c.path.join()} className={cls()} href="#shop" onClick={(e) => { e.preventDefault(); setOpen(false); openShop({ pet: c.pet, path: c.path }); }}><Icon name="grid" />{c.label}<span className="muted">{c.pet === "dog" ? "Dogs" : "Cats"}{c.parent ? " · " + c.parent : ""}</span></a>)}</> : null}
            {prods.length ? <><h6>Products</h6>{prods.map((p) => <a key={p.id} className={cls()} href={`/product/${p.id}`}><img src={pimg(p.img, 64)} alt="" />{short(p)}<span className="price">{inr(p.p)}</span></a>)}</> : null}
            {faqs.length ? <><h6>Answers</h6>{faqs.map((f) => <a key={f.q} className={cls()} href="#care" onClick={() => { setOpen(false); focusFaq(f.q); }}><Icon name="chat" />{f.q}</a>)}</> : null}
          </>
        )}
      </div>
    </div>
  );
}


// Delivery location: a pincode picker under the "Deliver to" button. The pincode is saved and checkout
// starts with it. Big-city prefixes get a city name; anywhere else shows the pincode alone.
const CITY: Record<string, string> = { "560": "Bengaluru", "400": "Mumbai", "110": "Delhi", "600": "Chennai", "500": "Hyderabad", "411": "Pune", "700": "Kolkata", "380": "Ahmedabad", "302": "Jaipur", "122": "Gurugram", "201": "Noida" };
const placeOf = (pin: string) => CITY[pin.slice(0, 3)] ?? "Pincode";
function LocPicker() {
  const { pin, setPin, toast } = useSite();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    setV(pin); setErr(false);
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("pointerdown", out); addEventListener("keydown", key);
    return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", key); };
  }, [open, pin]);
  const save = () => {
    if (!/^[1-9]\d{5}$/.test(v)) { setErr(true); return; }
    setPin(v); setOpen(false);
    toast(`Delivering to ${placeOf(v) === "Pincode" ? "" : placeOf(v) + " "}${v}. Arrives 5 to 7 days after it ships.`);
  };
  return (
    <div className="loc-wrap" ref={box}>
      <button className="loc" type="button" aria-label={`Delivery location ${pin}, change`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="pin" /><span><small>Deliver to</small><b>{placeOf(pin)} {pin}</b></span><Icon name="caret" className="ico caret" />
      </button>
      {open ? (
        <form className="loc-pop" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <b>Where should we deliver?</b>
          <small>We deliver across India, 5 to 7 days after your order ships.</small>
          <div className="loc-row">
            <input autoFocus inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digit pincode" aria-label="Pincode" aria-invalid={err}
              value={v} onChange={(e) => { setV(e.target.value.replace(/\D/g, "")); setErr(false); }} />
            <button className="btn navy sm" type="submit">Save</button>
          </div>
          {err ? <p className="loc-err" role="alert">Enter a valid 6 digit pincode.</p> : null}
        </form>
      ) : null}
    </div>
  );
}
