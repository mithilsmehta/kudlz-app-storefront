"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MS, P as ICONS } from "@/components/zip-reference/lib/icons";
import type { P } from "@/components/zip-reference/lib/products";
import { brandName, inr, short, pimg } from "@/components/zip-reference/lib/catalog";
import { useSite } from "@/components/zip-reference/lib/store";

export function Icon({ name, className = "ico" }: { name: string; className?: string }) {
  if (MS[name]) return <span className={className + " ms"} data-i={MS[name]} aria-hidden="true" />;
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] ?? "" }} />;
}

// Coded illustration (an SVG string from lib/art) inside a wrapper element.
export function Art({ html, className, as: Tag = "span", style }: { html: string; className?: string; as?: "span" | "div"; style?: CSSProperties }) {
  return <Tag className={className} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
}

// Words that blur in one after another (the parent carries data-words; IntersectionObserver adds .in).
export function words(text: string, start = 0) {
  return text.split(/(\s+)/).filter(Boolean).map((w, i) =>
    /^\s+$/.test(w) ? w : <span key={i} className="w" style={{ "--wi": start + Math.floor(i / 2) } as CSSProperties}>{w}</span>,
  );
}

// Segmented control with a pill that glides to the pressed option.
export function Seg({ options, value, onChange, className }: { options: { v: string; label: ReactNode }[]; value: string; onChange: (v: string) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  // only a real switch slides the pill; first placement and re-measures (late fonts, resizes) snap, because a slide
  // started by a re-measure was sometimes painted frozen half way
  const place = () => {
    const seg = ref.current;
    const pill = seg?.querySelector<HTMLElement>(".seg-pill");
    const on = seg?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!pill || !on) return;
    const slide = last.current !== null && last.current !== value;
    last.current = value;
    if (!slide) pill.style.transition = "none";
    pill.style.width = on.offsetWidth + "px";
    pill.style.left = on.offsetLeft + "px"; // left, not a transform: a GPU layer here sometimes painted a stale mid-animation pill
    if (!slide) { void pill.offsetWidth; pill.style.transition = ""; }
  };
  useLayoutEffect(place, [value]);
  // re-place whenever the buttons change size (fonts and icons arriving late used to leave the pill a sliver)
  useEffect(() => {
    const ro = new ResizeObserver(place);
    ref.current?.querySelectorAll("button").forEach((b) => ro.observe(b));
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={"seg" + (className ? " " + className : "")} ref={ref}>
      <i className="seg-pill" aria-hidden="true" />
      {options.map((o) => <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.label}</button>)}
    </div>
  );
}

// The demo's CTA: Magic UI shimmer button parts (a spark runs round the edge).
export const ShimmerBits = () => (<><span className="sh-wrap" aria-hidden="true"><span className="sh-spark" /></span><span className="sh-back" aria-hidden="true" /></>);
export const ShimmerHi = () => <span className="sh-hi" aria-hidden="true" />;

// Product photos are the one thing that is not drawn: they are the real packs.
export function ProductCard({ p }: { p: P }) {
  const { cart, wish, add, dec, toggleWish } = useSite();
  const off = p.m > p.p ? Math.round((1 - p.p / p.m) * 100) : 0;
  const qty = cart[p.id] ?? 0;
  const pop = (e: React.MouseEvent<HTMLButtonElement>) => { const b = e.currentTarget; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); };
  return (
    <article className="card sq" data-spot>
      <div className="img"><img src={pimg(p.img, 384)} srcSet={`${pimg(p.img, 256)} 256w, ${pimg(p.img, 384)} 384w, ${pimg(p.img, 640)} 640w`} sizes="(max-width: 640px) 46vw, 240px" alt={p.t} loading="lazy" decoding="async" /></div>
      {off ? <span className="off">{off}% off</span> : null}
      <button className="wish" aria-pressed={wish.includes(p.id)} aria-label={`Save ${p.t} to wishlist`} onClick={(e) => { pop(e); toggleWish(p.id); }}><Icon name="heart" /></button>
      <p className="brand">{brandName(p.b)}</p>
      <h4 className="title" title={p.t}><a className="card-link" href={`/product/${p.id}`}>{short(p)}</a></h4>
      <div className="foot">
        <span className="price">{inr(p.p)}{off ? <s>{inr(p.m)}</s> : null}</span>
        {qty ? (
          <div className="qty" role="group" aria-label={`${p.t} in bag`}>
            <button aria-label={`One less ${p.t}`} onClick={() => dec(p.id)}><Icon name="minus" /></button>
            <b aria-live="polite">{qty}</b>
            <button aria-label={`One more ${p.t}`} onClick={(e) => add(p.id, e.currentTarget)}><Icon name="plus" /></button>
          </div>
        ) : <button className="add" aria-label={`Add ${p.t} to bag`} onClick={(e) => add(p.id, e.currentTarget)}><Icon name="plus" /></button>}
      </div>
    </article>
  );
}

// Horizontal rail: native touch scroll, mouse drag with momentum, prev / next arrows at its left and right ends (dimmed at each end).
export function Rail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState([true, false]);
  // one press = one full set of cards (the visible width plus the gap after it), so a card is never left half shown
  const go = (dir: number) => { const r = ref.current!, s = getComputedStyle(r); r.scrollBy({ left: dir * (r.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + parseFloat(s.columnGap)), behavior: "smooth" }); };
  useEffect(() => {
    const r = ref.current!;
    const at = () => setEnds([r.scrollLeft < 8, r.scrollLeft + r.clientWidth > r.scrollWidth - 8]);
    at();
    r.addEventListener("scroll", at, { passive: true });
    const ro = new ResizeObserver(at); ro.observe(r);
    let down = false, sx = 0, sl = 0, v = 0, lx = 0, moved = false;
    const pd = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = lx = e.clientX; sl = r.scrollLeft; v = 0; };
    const pm = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; r.classList.add("dragging"); } r.scrollLeft = sl - dx; v = e.clientX - lx; lx = e.clientX; };
    const pu = () => {
      if (!down) return;
      down = false;
      r.classList.remove("dragging");
      const glide = () => { if (Math.abs(v) < 0.5) return; r.scrollLeft -= v; v *= 0.92; requestAnimationFrame(glide); };
      glide();
    };
    const ck = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    r.addEventListener("pointerdown", pd);
    addEventListener("pointermove", pm);
    addEventListener("pointerup", pu);
    r.addEventListener("click", ck, true);
    return () => { r.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); r.removeEventListener("click", ck, true); r.removeEventListener("scroll", at); ro.disconnect(); };
  }, []);
  return (
    <div className={"rail-wrap" + (ends[0] && ends[1] ? " fits" : "")}>
      <button type="button" className="rail-arrow prev" aria-label="Scroll back" disabled={ends[0]} onClick={() => go(-1)}><Icon name="arrow" /></button>
      <div className="rail" ref={ref}>{children}</div>
      <button type="button" className="rail-arrow next" aria-label="Scroll forward" disabled={ends[1]} onClick={() => go(1)}><Icon name="arrow" /></button>
    </div>
  );
}

// The painted breed icons (Kudlz-site-art dogs + cats, cream tiles resized to 160 and 320 px).
const BREED_IMG: Record<string, string> = { "Golden Retriever": "golden-retriever", "Labrador Retriever": "labrador-retriever", "German Shepherd": "german-shepherd", Beagle: "beagle", "Shih Tzu": "shih-tzu", Rottweiler: "rottweiler", Boxer: "boxer", "Indie / Desi": "indie-desi", Persian: "persian", "Persian Cat": "persian", "British Shorthair": "british-shorthair", "Maine Coon": "maine-coon", Bengal: "bengal" };
export function BreedIcon({ name, className = "", size = 72 }: { name: string; className?: string; size?: number }) {
  const f = BREED_IMG[name];
  if (!f) return null;
  return <img className={(className + " tile").trim()} src={`/zip-reference/breeds/${f}-sm.webp`} srcSet={`/zip-reference/breeds/${f}-sm.webp 160w, /breeds/${f}.webp 320w`} sizes={`${size}px`} width={size} height={size} alt="" loading="lazy" />;
}

// A dropdown in the site's own look (the browser's default list ignored the design): a pill that shows the choice and
// a squircle list under it. Keyboard: Enter / Space / arrows open it, arrows move, Enter picks, Esc closes, Home / End jump.
export function Menu({ label, value, options, onChange, className = "" }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const cur = Math.max(0, options.findIndex(([v]) => v === value));
  const show = () => { setAt(cur); setOpen(true); };
  const close = (back = true) => { setOpen(false); if (back) btn.current?.focus(); };
  const pick = (i: number) => { onChange(options[i][0]); close(); };
  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("pointerdown", out);
    return () => removeEventListener("pointerdown", out);
  }, [open]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => (i + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => (i - 1 + options.length) % options.length); }
    else if (e.key === "Home") { e.preventDefault(); setAt(0); }
    else if (e.key === "End") { e.preventDefault(); setAt(options.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(at); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close(false);
  };
  return (
    <div className={"menu " + className} ref={root}>
      <button ref={btn} type="button" className="chip sort" aria-haspopup="listbox" aria-expanded={open} onClick={() => (open ? close() : show())}
        onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); show(); } }}>
        <span>{label}</span><b>{options[cur][1]}</b><Icon name="caret" className="ico caret" />
      </button>
      {open ? (
        <ul ref={list} className="menu-list sq" role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`mi-${label}-${at}`} onKeyDown={key}>
          {options.map(([v, l], i) => (
            <li key={v} id={`mi-${label}-${i}`} role="option" aria-selected={v === value} className={i === at ? "on" : ""} onPointerMove={() => setAt(i)} onClick={() => pick(i)}>
              <span>{l}</span>{v === value ? <Icon name="check" /> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

// A chapter's label: the icon, the clock time, what it is and which stop of the day this is.
export function Mark({ t, p, ic, step }: { t: string; p: string; ic?: string; step?: string }) {
  return <span className="mark" data-reveal>{ic ? <Icon name={ic} /> : null}<span className="t">{t}</span><span className="p">{p}</span>{step ? <span className="step">{step}</span> : null}</span>;
}

// The bridge at the end of a chapter: says what comes next and jumps there.
export function Next({ to, t, p, lead = "Next stop" }: { to: string; t: string; p: string; lead?: string }) {
  return <a className="next-stop" href={"#" + to} data-reveal><span className="ns-l">{lead}</span><span className="ns-t">{t}</span><b>{p}</b><Icon name="down" /></a>;
}
