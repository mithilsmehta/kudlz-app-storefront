import { C, sh, circ } from "./referenceHomeArt";
import type { PetKey } from "./content";
import { MS } from "./icons";

const PATH = "M22 0 C34 60 10 120 22 180 S36 300 20 360 S6 480 22 540 S38 660 22 720 S8 840 22 900 S34 960 22 1000";
const KICK = "M22 0 C23 150 34 330 31 500 S12 850 6 1000";

const FRISBEE = `<svg viewBox="-20 -20 40 40">${sh(circ(0, 0, 18), C.orange, { grain: 0.5 })}<circle r="12.5" fill="none" stroke="${C.o600}" stroke-width="2"/><circle r="5" fill="${C.navy}"/><path d="M-14 -4 A15 15 0 0 1 -4 -14" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
const wraps = (rot: number, bow: number) =>
  `<g transform="rotate(${rot})">${[-15, -11.5, -8, -4.5, -1, 2.5, 6, 9.5, 13, 16.5].map((y) => `<path d="M-22 ${y} Q0 ${y - bow} 22 ${y}"/>`).join("")}</g>`;
const YARN = `<svg viewBox="-20 -20 40 40" overflow="visible"><defs><clipPath id="kzyb"><circle r="18"/></clipPath><clipPath id="kzyh"><path d="M-22 6 C-8 4 4 -4 9 -22 L24 -24 L24 24 L-24 24 Z"/></clipPath></defs>${sh(circ(0, 0, 18), C.o400, { grain: 0.5 })}<g clip-path="url(#kzyb)" fill="none" stroke="${C.o600}" stroke-width="1.5" stroke-linecap="round">${wraps(-35, 7)}<g clip-path="url(#kzyh)"><circle r="18" fill="${C.o400}" stroke="none"/>${wraps(50, 9)}</g><path d="M-22 6 C-8 4 4 -4 9 -22" stroke-width="2"/></g><path d="M-12 -10 A15 15 0 0 1 -2 -16" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55"/></svg>`;

type Stop = { id: string; label: string; ic: string; now?: boolean };
let off: (() => void) | null = null;
let mounts = 0;

/** `words` are the bar's labels, from Strapi (Home Page text, journey.*); each falls back to the built-in wording. */
export function mountHomeThread(el: HTMLElement, pet: PetKey, stops: Stop[], words: { goTo?: string; now?: string; scroll?: string; backToStart?: string } = {}) {
  const w = { goTo: "Go to {stop}", now: "now", scroll: "Scroll the page (drag)", backToStart: "Back to the beginning", ...words }
  off?.();
  const dog = pet === "dog";
  el.className = `thread ${dog ? "is-dog" : "is-cat"}`;
  el.innerHTML = `
    <svg class="th-line" viewBox="0 0 44 1000" preserveAspectRatio="none" aria-hidden="true">
      ${dog ? `<mask id="kz-rev" maskUnits="userSpaceOnUse" x="-60" y="-20" width="164" height="1040"><path class="th-rev" d="${KICK}" pathLength="1"/></mask>` : ""}
      ${dog ? `<path class="th-ghost" d="${KICK}"/>` : ""}
      <path class="th-bg" d="${dog ? KICK : PATH}"${dog ? ` mask="url(#kz-rev)"` : ""}/>
      <path class="th-fg" d="${dog ? KICK : PATH}" pathLength="1"/>
    </svg>
    <svg class="th-lead" viewBox="0 0 44 100" preserveAspectRatio="none" aria-hidden="true"><path d="M22 0 V100"/></svg>
    <div class="th-stops">${stops.map((s) => `<button class="th-stop" data-go="${s.id}" aria-label="${w.goTo.replace("{stop}", s.label)}${s.now ? ` (${w.now})` : ""}"><span class="ico ms" data-i="${MS[s.ic] ?? ""}" aria-hidden="true"></span>${s.now ? `<span class="now" aria-hidden="true"></span>` : ""}<span class="tip">${s.label}${s.now ? " · now" : ""}</span></button>`).join("")}</div>
    ${dog ? "" : `<svg class="th-tail" aria-hidden="true"><path/></svg>`}
    <button class="th-thumb" aria-label="${w.scroll}">${dog ? FRISBEE : YARN}<span class="thumb-tip">${w.backToStart}</span></button>
`;
  const path = el.querySelector<SVGPathElement>(".th-fg")!;
  const rev = el.querySelector<SVGPathElement>(".th-rev");
  const thumb = el.querySelector<HTMLElement>(".th-thumb")!;
  const stopEls = [...el.querySelectorAll<HTMLElement>(".th-stop")];
  el.querySelector(".th-teddy")?.addEventListener("click", () => dispatchEvent(new CustomEvent("kz:teddy")));
  const len = path.getTotalLength();
  // The SVG path is static. Sample it once instead of querying SVG geometry
  // after each frame's DOM writes (which can force synchronous layout).
  const points = Array.from({ length: 513 }, (_, i) => path.getPointAtLength(i / 512 * len));
  let width = 0, height = 0, maxScroll = 1, radius = thumb.clientWidth * .45;
  let spin = 0, raf = 0;

  const at = (p: number) => {
    const index = Math.max(0.01, Math.min(0.99, p)) * 512;
    const i = Math.floor(index), blend = index - i, a = points[i], b = points[i + 1];
    return [(a.x + (b.x - a.x) * blend) / 44 * width, (a.y + (b.y - a.y) * blend) / 1000 * height];
  };
  const progress = () => maxScroll > 0 ? scrollY / maxScroll : 0;

  const layoutStops = () => {
    const positions = stopEls.map((b) => {
      const sec = document.getElementById(b.dataset.go!);
      return sec ? Math.min(1, (sec.getBoundingClientRect().top + scrollY - innerHeight * 0.3) / Math.max(1, maxScroll)) : null;
    });
    stopEls.forEach((b, i) => {
      const p = positions[i];
      if (p === null) return;
      b.dataset.p = String(p);
      if (gathered || b.dataset.moving) return;
      const [x, y] = at(p);
      b.style.translate = `${x}px ${y}px`;
    });
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tail = el.querySelector<SVGPathElement>(".th-tail path");
  const SEG = 18, SEG_L = 4.2;
  let s = -1, v = 0, Lpx = 1, last = 0, still = 0, prun = 0;
  const rope = Array.from({ length: SEG }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  const measure = () => {
    let L = 0, [ax, ay] = at(0);
    for (let i = 1; i <= 100; i++) { const [bx, by] = at(i / 100); L += Math.hypot(bx - ax, by - ay); ax = bx; ay = by; }
    Lpx = L || 1;
  };
  const physics = (now: number) => {
    prun = 0;
    const dt = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const target = progress() * Lpx;
    const r = radius;
    if (r < 1) { s = -1; rope[0].x = rope[0].y = 0; last = 0; return; }
    if (s < 0 || reduce || dragging) { s = target; v = 0; }
    const k = 120, c = 2 * Math.sqrt(k) * 0.5;
    v += (k * (target - s) - c * v) * dt;
    const ds = v * dt;
    s += ds;
    if (!dog) spin += (ds / r) * (180 / Math.PI);
    const st = dog ? 0 : Math.min(0.1, Math.abs(v) / 9000);
    const [x, y] = at(s / Lpx);
    path.style.strokeDashoffset = String(1 - s / Lpx); if (rev) rev.style.strokeDashoffset = path.style.strokeDashoffset;
    if (dog) { thumb.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; thumb.querySelector<SVGElement>("svg")!.style.rotate = `${Math.max(-14, Math.min(14, v / 60)).toFixed(1)}deg`; }
    else thumb.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${(1 - st * 0.6).toFixed(3)}, ${(1 + st).toFixed(3)}) rotate(${spin.toFixed(1)}deg)`;
    let moved = 0;
    if (tail) {
      const a = ((spin + 40) * Math.PI) / 180;
      const ax = x + Math.cos(a) * r, ay = y + Math.sin(a) * r;
      if (!rope[0].x && !rope[0].y) rope.forEach((q, i) => { q.x = q.px = ax; q.y = q.py = ay + i * SEG_L; });
      rope[0].x = rope[0].px = ax; rope[0].y = rope[0].py = ay;
      for (let i = 1; i < SEG; i++) {
        const q = rope[i], vx = (q.x - q.px) * 0.97, vy = (q.y - q.py) * 0.97;
        q.px = q.x; q.py = q.y;
        q.x += vx; q.y += vy + 1400 * dt * dt;
        moved = Math.max(moved, Math.abs(vx) + Math.abs(vy));
      }
      for (let it = 0; it < 6; it++) {
        for (let i = 1; i < SEG; i++) {
          const p0 = rope[i - 1], q = rope[i], dx = q.x - p0.x, dy = q.y - p0.y, d = Math.hypot(dx, dy) || 1, f = (d - SEG_L) / d;
          if (i > 1) { p0.x += dx * f * 0.5; p0.y += dy * f * 0.5; q.x -= dx * f * 0.5; q.y -= dy * f * 0.5; }
          else { q.x -= dx * f; q.y -= dy * f; }
          const ox = q.x - x, oy = q.y - y, od = Math.hypot(ox, oy);
          if (i > 2 && od < r + 1) { q.x = x + (ox / (od || 1)) * (r + 1); q.y = y + (oy / (od || 1)) * (r + 1); }
        }
      }
      tail.setAttribute("d", "M" + rope.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" L"));
    }
    still = Math.abs(v) < 1 && Math.abs(target - s) < 0.5 && moved < 0.05 ? still + 1 : 0;
    if (still < 20) prun = requestAnimationFrame(physics); else last = 0;
  };
  const wake = () => { if (!prun) prun = requestAnimationFrame(physics); };

  const draw = () => {
    raf = 0;
    const p = progress();
    wake();
    let cur = -1;
    stopEls.forEach((b, i) => { if (+(b.dataset.p ?? 2) <= p + 0.002) cur = i; });
    stopEls.forEach((b, i) => { b.classList.toggle("passed", i < cur); if (i === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    el.classList.toggle("at-end", p > 0.985); el.classList.toggle("away", p > 0.002);
  };
  const glide = (b: HTMLElement, from: number, to: number, dur: number, delay: number, show: boolean) => new Promise<void>((done) => {
    b.dataset.moving = "1";
    const t0 = performance.now() + delay;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / dur)), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const [x, y] = at(from + (to - from) * e);
      b.style.translate = `${x}px ${y}px`;
      b.style.opacity = String(show ? e : 1 - e);
      b.style.scale = String(show ? 0.4 + 0.6 * e : 1 - 0.6 * e);
      if (t < 1) requestAnimationFrame(step); else { delete b.dataset.moving; done(); }
    };
    requestAnimationFrame(step);
  });
  let gathered = false;
  const gather = () => {
    gathered = true;
    el.classList.add("tucked");
    const p = progress();
    stopEls.forEach((b, i) => { b.style.pointerEvents = "none"; glide(b, +(b.dataset.p ?? p), p, 380, i * 25, false); });
  };
  const fanOut = () => {
    if (!gathered) return;
    gathered = false;
    const p = progress();
    let left = stopEls.length;
    stopEls.forEach((b, i) => glide(b, p, +(b.dataset.p ?? p), 420, i * 35, true).then(() => { b.style.pointerEvents = ""; b.style.scale = ""; b.style.opacity = ""; if (!--left) el.classList.remove("tucked"); }));
  };
  let armed = false;
  const onScroll = () => { if (armed) fanOut(); if (!raf) raf = requestAnimationFrame(draw); el.classList.add("moving"); clearTimeout(idleT); idleT = window.setTimeout(() => el.classList.remove("moving"), 1500); };
  let idleT = 0;
  const onResize = () => {
    width = el.clientWidth; height = el.clientHeight;
    maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const L0 = Lpx; measure(); if (s > 0) s *= Lpx / L0; layoutStops(); draw();
  };
  el.addEventListener("pointerenter", wake);
  el.addEventListener("pointerleave", wake);

  let dragging = false, dragged = false, pointerStart = 0;
  const toY = (clientY: number) => {
    const r = el.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
    // A drag must follow the pointer immediately; CSS smooth scrolling would
    // otherwise restart an easing animation for every pointermove event.
    scrollTo({ top: p * maxScroll, behavior: dragging || reduce ? "instant" : "smooth" });
  };
  thumb.addEventListener("pointerdown", (e) => { dragging = true; dragged = false; pointerStart = e.clientY; thumb.setPointerCapture(e.pointerId); el.classList.add("dragging"); e.preventDefault(); });
  thumb.addEventListener("pointermove", (e) => { if (dragging) { if (Math.abs(e.clientY - pointerStart) > 3) dragged = true; toY(e.clientY); } });
  thumb.addEventListener("pointerup", () => { dragging = false; el.classList.remove("dragging"); });
  el.querySelector(".th-line")!.addEventListener("pointerdown", (e) => toY((e as PointerEvent).clientY));
  thumb.addEventListener("click", () => { if (!dragged) scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  thumb.addEventListener("pointercancel", () => { dragging = false; el.classList.remove("dragging"); });
  thumb.addEventListener("keydown", (e) => {
    const step = { ArrowDown: 0.06, ArrowUp: -0.06, PageDown: 0.15, PageUp: -0.15 }[e.key];
    if (step) { e.preventDefault(); scrollBy({ top: step * document.documentElement.scrollHeight }); }
  });
  stopEls.forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.go!)?.scrollIntoView({ behavior: "smooth" })));

  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  ro.observe(el);
  const thumbSize = new ResizeObserver(([entry]) => { radius = entry.contentRect.width * .45; wake(); });
  thumbSize.observe(thumb);
  onResize();
  let armTimer = 0;
  if (mounts++ > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { gather(); armTimer = window.setTimeout(() => (armed = true), 800); }
  off = () => { clearTimeout(armTimer); clearTimeout(idleT); cancelAnimationFrame(raf); cancelAnimationFrame(prun); removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); ro.disconnect(); thumbSize.disconnect(); };
  return off;
}
