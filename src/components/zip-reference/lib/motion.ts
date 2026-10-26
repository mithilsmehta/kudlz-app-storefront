"use client";
// The motion layer: scroll reveals, pointer effects (spotlight, magnetic, tilt), the paw trail,
// and the page-level scroll work (sky colour per chapter, compact header).
// Pointer effects use one delegated listener, so new React content needs no re-wiring.
import { useEffect } from "react";

// In page order. Chapters with a label are the day's stops (the scroll thread shows them); the rest only set the sky.
export const CHAPTERS = [
  { id: "hero", sky: "#FFFFFF", dark: false, label: "", ic: "" },
  { id: "shop", sky: "#FFFFFF", dark: false, label: "", ic: "" },
  { id: "offers", sky: "#FFFFFF", dark: false, label: "", ic: "" },
  { id: "day", sky: "#FFFFFF", dark: false, label: "", ic: "" },
  { id: "morning", sky: "#FFF3E6", dark: false, label: "7:30 am · Breakfast", ic: "sunrise" },
  { id: "lunch", sky: "#FFFFFF", dark: false, label: "1:00 pm · Lunch", ic: "sun" },
  { id: "sunset", sky: "#FFD8B0", dark: false, label: "6:15 pm · Evening walk", ic: "sunset" },
  { id: "dusk", sky: "#10137A", dark: true, label: "8:00 pm · Celebrate", ic: "moonstar" },
  { id: "night", sky: "#00025A", dark: true, label: "10:30 pm · Karma", ic: "moon" },
  { id: "care", sky: "#00025A", dark: true, label: "Questions and help", ic: "chat" },
];

let io: IntersectionObserver | null = null;
// Watch everything that should reveal on scroll. Call after content changes; already revealed items are skipped.
export function observeReveals(root: ParentNode = document) {
  io ??= new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io!.unobserve(e.target); } }), { rootMargin: "0px 0px -50px 0px", threshold: 0.12 });
  root.querySelectorAll("[data-reveal-stagger]").forEach((p) => p.querySelectorAll(":scope > [data-reveal], :scope > .card").forEach((c, i) => (c as HTMLElement).style.setProperty("--d", `${Math.min(i, 8) * 70}ms`)));
  // the hero waits for the loader to finish; everything else reveals on scroll
  root.querySelectorAll("[data-reveal]:not(.in), [data-words]:not(.in), .grid-cards > .card:not(.in), .rail > .card:not(.in)").forEach((el) => { if (!el.closest("#hero")) io!.observe(el); });
}
export const revealHero = () => document.querySelectorAll("#hero [data-reveal], #hero [data-words]").forEach((x) => x.classList.add("in"));

export function usePageMotion(fine: boolean, reduce: boolean) {
  // sky colour, dark chapters, compact header
  useEffect(() => {
    let lastY = scrollY, ticking = false;
    const onScroll = () => {
      ticking = false;
      const y = scrollY, mid = innerHeight * 0.45;
      let active = CHAPTERS[0];
      for (const c of CHAPTERS) { const el = document.getElementById(c.id); if (el && el.getBoundingClientRect().top < mid) active = c; }
      const sky = document.getElementById("sky");
      if (sky) sky.style.backgroundColor = active.sky;
      const dark = active.dark ? "1" : "0";
      if (document.body.dataset.dark !== dark) document.body.dataset.dark = dark; // same value still restyles the page
      const h = document.getElementById("site-header");
      if (h) {
        if (y > 140 && y > lastY + 4) h.classList.add("compact");
        else if (y < lastY - 4 || y < 140) h.classList.remove("compact");
        h.classList.toggle("scrolled", y > 24); // frosted glass whenever the page is under the header, scrolling up or down
      }
      lastY = y;
    };
    const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
    addEventListener("scroll", tick, { passive: true });
    addEventListener("resize", onScroll);
    onScroll();
    return () => { removeEventListener("scroll", tick); removeEventListener("resize", onScroll); };
  }, []);

  // spotlight border, magnetic CTAs, gentle tilt (pointer only), one delegated listener
  useEffect(() => {
    if (!fine) return;
    let mag: HTMLElement | null = null, tilt: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const t = e.target as Element;
      const spot = t.closest<HTMLElement>("[data-spot]");
      if (spot) { const r = spot.getBoundingClientRect(); spot.style.setProperty("--mx", `${e.clientX - r.left}px`); spot.style.setProperty("--my", `${e.clientY - r.top}px`); }
      const m = t.closest<HTMLElement>("[data-magnetic]");
      if (mag && mag !== m) mag.style.transform = "";
      mag = m;
      if (m) { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`; }
      const tl = t.closest<HTMLElement>("[data-tilt]");
      if (tilt && tilt !== tl) tilt.style.transform = "";
      tilt = tl;
      if (tl) { const r = tl.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; tl.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`; }
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [fine]);

  // faint paw prints on fast cursor moves (the demo's paw cursor trail)
  useEffect(() => {
    if (!fine || reduce) return;
    let lx = 0, ly = 0, flip = false, last = 0;
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (Math.hypot(e.clientX - lx, e.clientY - ly) < 90 || now - last < 60) return;
      const ang = (Math.atan2(e.clientY - ly, e.clientX - lx) * 180) / Math.PI + 90;
      lx = e.clientX; ly = e.clientY; last = now; flip = !flip;
      const p = document.createElement("i");
      p.className = "paw-print";
      p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--r:${ang}deg;--o:${flip ? 7 : -7}px`;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 900);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [fine, reduce]);
}
