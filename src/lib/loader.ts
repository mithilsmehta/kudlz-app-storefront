const f = (n: number) => n.toFixed(1);
const FROM = 0.5, TO = 3.45;
const MIN = (TO - FROM) * 1000;

function scene(film = true) {
  if (!film) return `<div class="ld-pool"><img src="/images/loader/kudlz-water.jpg" alt="" aria-hidden="true"></div>`;
  return `<div class="ld-pool"><video src="/images/loader/kudlz-water.mp4#t=${FROM}" poster="/images/loader/kudlz-water.jpg" muted playsinline preload="auto" aria-hidden="true"></video></div>`;
}

export function runLoader(ready: Promise<unknown>): Promise<void> {
  const el = document.getElementById("loader")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reload = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
  const seen = !reload && (() => { try { return sessionStorage.getItem("kz-seen") === "1"; } catch { return false; } })();
  const stage = el.querySelector<HTMLElement>(".ld-stage")!;
  stage.innerHTML = scene(!(seen || reduce));
  const video = stage.querySelector("video")!;
  const txt = el.querySelector<HTMLElement>(".ld-txt")!, pct = el.querySelector<HTMLElement>(".ld-pct")!;
  document.documentElement.classList.add("is-loading");

  let loaded = false;
  ready.then(() => (loaded = true));
  const t0 = performance.now();
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  return new Promise((done) => {
    if (seen || reduce) { ready.then(() => finish(true)); return; }

    if (video.currentTime < FROM - 0.1) video.addEventListener("loadedmetadata", () => { if (video.currentTime < FROM - 0.1) video.currentTime = FROM; }, { once: true });
    let filmOk = true;
    video.play().catch(() => (filmOk = false));
    let shown = 0;
    const tick = (now: number) => {
      if (filmOk && now - t0 > 2500 && video.currentTime <= FROM + 0.01) filmOk = false;
      const p = filmOk ? (video.currentTime - FROM) / (TO - FROM) : (now - t0) / MIN;
      const goal = Math.min(Math.max(0, p), loaded ? 1 : 0.92);
      shown += (goal - shown) * 0.3;
      pct.textContent = Math.round(shown * 100) + "%";
      if (loaded && (filmOk ? video.currentTime >= TO || video.ended : now - t0 > MIN)) finale();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    async function finale() {
      try { sessionStorage.setItem("kz-seen", "1"); } catch { /* storage blocked: the loader just replays next visit */ }
      txt.textContent = "all set";
      pct.textContent = "100%";
      bubbles(0.5);
      await wait(1250);
      finish(false);
    }

    function finish(instant: boolean) {
      document.documentElement.classList.remove("is-loading");
      document.dispatchEvent(new CustomEvent("kz:loaded"));
      const revealed = () => { video?.pause(); document.dispatchEvent(new CustomEvent("kz:revealed")); };
      if (instant) { el.style.display = "none"; document.getElementById("ld-fx")?.remove(); done(); return revealed(); }
      lensReveal(el, 0.55).then(() => { el.style.display = "none"; revealed(); });
      done();
    }
  });
}

type Lens = { el: HTMLElement; x: number; y: number; r: number };
let lenses: Lens[] = [];
function bubbles(k: number) {
  const fx = document.createElement("div");
  fx.id = "ld-fx";
  fx.setAttribute("aria-hidden", "true");
  document.body.appendChild(fx);
  const W = innerWidth, H = innerHeight, s = Math.min(1, W / 1200);
  const st = document.querySelector("#loader .ld-pool")?.getBoundingClientRect();
  const cx = st ? st.left + st.width / 2 : W / 2, cy = st ? st.top + st.height / 2 : H / 2;
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2 + Math.random() * 0.3, dist = (130 + Math.random() * 230) * Math.max(0.6, s);
    const d = document.createElement("i");
    d.className = "ld-drop2";
    const len = 10 + Math.random() * 16;
    d.style.cssText = `left:${cx}px;top:${cy}px;width:${len}px;height:${Math.max(3, len * 0.42)}px`;
    fx.appendChild(d);
    const deg = (a * 180) / Math.PI, r0 = 26 * Math.max(0.6, s);
    d.animate([
      { transform: `translate(-50%,-50%) rotate(${deg}deg) translateX(${r0}px) scale(.4)`, opacity: 0 },
      { transform: `translate(-50%,-50%) rotate(${deg}deg) translateX(${r0 + dist * 0.45}px) scale(1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(-50%,-50%) rotate(${deg}deg) translateX(${r0 + dist}px) translateY(${18 + Math.random() * 24}px) scale(.6)`, opacity: 0 },
    ], { duration: (520 + Math.random() * 360) * k * 2, delay: Math.random() * 260 * k * 2, fill: "forwards", easing: "cubic-bezier(.2,.7,.4,1)" });
  }
  const spots: [number, number, number][] = [[0.2, 0.32, 120], [0.52, 0.5, 70], [0.74, 0.18, 52], [0.62, 0.83, 44], [0.86, 0.46, 40], [0.12, 0.76, 34], [0.42, 0.14, 26], [0.32, 0.6, 22], [0.94, 0.8, 20], [0.06, 0.12, 18]];
  lenses = spots.map(([px, py, r0], i) => {
    const r = r0 * s + 8, x = px * W, y = py * H;
    const b = document.createElement("i");
    b.className = "ld-bubble";
    b.style.cssText = `left:${x}px;top:${y}px;width:${r * 2}px;height:${r * 2}px`;
    fx.appendChild(b);
    b.animate([{ transform: `translate(-50%,-50%) translate(${cx - x}px,${cy - y}px) scale(.08)`, opacity: 0 }, { transform: `translate(-50%,-50%) translate(${(cx - x) * 0.55}px,${(cy - y) * 0.55}px) scale(.4)`, opacity: 1, offset: 0.4 }, { transform: "translate(-50%,-50%) translate(0px,0px) scale(1)", opacity: 1 }], { duration: 1050, delay: 160 + i * 55, fill: "both", easing: "cubic-bezier(.3,.55,.35,1)" });
    return { el: b, x, y, r };
  });
  for (const [from, y, sz, d] of [[-1, 0.66, 20, 300], [1, 0.74, 15, 420], [1, 0.3, 11, 560]] as const) {
    const ball = document.createElement("i");
    ball.className = "ld-ball";
    ball.style.cssText = `top:${y * H}px;left:${from < 0 ? -40 : W + 40}px;width:${sz}px;height:${sz}px`;
    fx.appendChild(ball);
    const dist = (from < 0 ? 1 : -1) * W * (0.22 + Math.random() * 0.1);
    ball.animate([{ transform: "translate(0px,0px) rotate(0deg)" }, { transform: `translate(${dist * 0.6}px,-70px) rotate(${from * 260}deg)`, offset: 0.4 }, { transform: `translate(${dist * 0.86}px,0px) rotate(${from * 440}deg)`, offset: 0.72 }, { transform: `translate(${dist}px,-12px) rotate(${from * 540}deg)` }],
      { duration: 1400 * k, delay: d * k, fill: "forwards", easing: "cubic-bezier(.3,.6,.4,1)" });
  }
}
function lensReveal(el: HTMLElement, k: number) {
  return new Promise<void>((res) => {
    const t0 = performance.now(), dur = 1300 * k, maxR = Math.hypot(innerWidth, innerHeight);
    el.style.setProperty("-webkit-mask-composite", "source-in");
    el.style.setProperty("mask-composite", "intersect");
    lenses.forEach((L) => {
      L.el.getAnimations().forEach((a) => a.cancel());
      L.el.style.willChange = "transform";
    });
    const step = (now: number) => {
      const masks: string[] = [];
      const t = Math.min(1, (now - t0) / dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      lenses.forEach((L, i) => {
        const grow = Math.max(0, Math.min(1, e * 1.3 - i * 0.025));
        const r = i < 4 ? L.r + (i === 0 ? maxR * 1.1 : maxR * 0.5) * grow : L.r * (1 + 0.8 * grow);
        const S = r / L.r;
        L.el.style.transform = `translate(-50%, -50%) scale(${S.toFixed(4)})`;
        L.el.style.opacity = String(Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.3)));
        if (i < 4) masks.push(`radial-gradient(circle ${r.toFixed(1)}px at ${L.x.toFixed(1)}px ${L.y.toFixed(1)}px, transparent 99%, #000 100%)`);
      });
      el.style.setProperty("-webkit-mask-image", masks.join(","));
      el.style.setProperty("mask-image", masks.join(","));
      if (t < 1) requestAnimationFrame(step);
      else {
        const fx = document.getElementById("ld-fx");
        fx?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).finished.then(() => fx.remove());
        res();
      }
    };
    requestAnimationFrame(step);
  });
}
