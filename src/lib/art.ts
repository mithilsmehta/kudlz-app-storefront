// KUDLZ art kit: the few illustrations still drawn in code (the Charwaha family cards and the scroll thread's
// yarn ball and frisbee), in the brand kit's "mid-century flat + grain" style: flat colour blocks, no outlines,
// navy stipple for shading, print grain over everything. Palette is the site's: navy #00025A, orange shades, white, tints.

export const C = {
  navy: "#00025A",
  navy2: "#1B1F80",
  orange: "#FF7B00",
  o600: "#E56A00",
  o400: "#FF9A3D",
  o300: "#FFB870",
  o100: "#FFD8B0",
  o50: "#FFF3E6",
  paper: "#FFFDF8",
  tint: "#ECEDF7",
  mute: "#8A8CA8",
  sky: "#9CC3FF",
};

// ids come from the drawing itself, so the server and the browser produce the same markup
const id = (p: string, seed: unknown) => { const s = JSON.stringify(seed); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return p + (h >>> 0).toString(36); };

// ---------- Shared defs (crayon texture, stipple, edge mask, crayon filters). Injected once. ----------
// The texture is dry crayon on rough paper: print grain plus hundreds of short waxy strokes, light and
// navy, mostly one way like a hand pass. Tiled over every shape, so no filter runs for it.
function noiseURL() {
  const s = 200;
  const cv = document.createElement("canvas");
  cv.width = cv.height = s;
  const x = cv.getContext("2d")!;
  const img = x.createImageData(s, s);
  for (let i = 0; i < s * s; i++) {
    const r = Math.random();
    const o = i * 4;
    if (r < 0.14) { img.data[o] = 0; img.data[o + 1] = 2; img.data[o + 2] = 90; img.data[o + 3] = 40 + Math.random() * 80; }
    else if (r < 0.3) { img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = 30 + Math.random() * 90; }
  }
  x.putImageData(img, 0, 0);
  // mottling: soft patches of cool blue and white, the uneven wax lay-down in the reference
  for (let i = 0; i < 70; i++) {
    const px = Math.random() * s, py = Math.random() * s, r = 8 + Math.random() * 30, cool = Math.random() < 0.55;
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r);
      g.addColorStop(0, cool ? `rgba(47,107,216,${0.06 + Math.random() * 0.08})` : `rgba(255,255,255,${0.12 + Math.random() * 0.18})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2);
    }
  }
  x.lineCap = "round";
  for (let i = 0; i < 1100; i++) {
    const a = -0.5 + (Math.random() - 0.5) * 0.9, len = 3 + Math.random() * 11, px = Math.random() * s, py = Math.random() * s;
    const light = Math.random() < 0.62;
    x.strokeStyle = light ? `rgba(255,255,255,${0.18 + Math.random() * 0.4})` : `rgba(0,2,90,${0.08 + Math.random() * 0.16})`;
    x.lineWidth = 0.6 + Math.random() * 1.3;
    // draw each stroke at its wrapped copies too, so the tile has no seams
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      x.beginPath(); x.moveTo(px + dx, py + dy); x.lineTo(px + dx + Math.cos(a) * len, py + dy + Math.sin(a) * len); x.stroke();
    }
  }
  return cv;
}

// Two baked maps for the crayon filter, so it never runs feTurbulence (live Perlin noise cost 3x frame
// time on animated drawings): a smooth wobble map for rough edges, and a speckle map for the spray.
function crayonMaps() {
  const mk = (s: number, draw: (x: CanvasRenderingContext2D) => void) => { const cv = document.createElement("canvas"); cv.width = cv.height = s; draw(cv.getContext("2d")!); return cv.toDataURL("image/png"); };
  const warp = mk(128, (x) => {
    const sm = document.createElement("canvas"); sm.width = sm.height = 16;
    const g = sm.getContext("2d")!, img = g.createImageData(16, 16);
    for (let i = 0; i < 256; i++) { img.data[i * 4] = Math.random() * 255; img.data[i * 4 + 1] = Math.random() * 255; img.data[i * 4 + 2] = 128; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(sm, 0, 0, 128, 128);
  });
  const dots = mk(128, (x) => {
    const img = x.createImageData(128, 128);
    for (let y = 0; y < 128; y += 2) for (let c = 0; c < 128; c += 2) {
      const v = Math.random() * 255, w = Math.random() * 255;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y + dy) * 128 + c + dx) * 4; img.data[o] = v; img.data[o + 1] = w; img.data[o + 3] = 255; }
    }
    x.putImageData(img, 0, 0);
  });
  return { warp, dots };
}

// Crayon filter for a whole drawing: edges roughened like wax dragged on paper, and an airbrush spray
// of speckles fading out around the silhouette (a little down and left), which stands in for a shadow.
// Units are CSS px, so the speckle size is the same on every drawing.
// The speckle tiles start at (0,0) in the drawing's own units, and feTile only repeats what lies inside the
// filter region. Root drawings and the loader always contain (0,0); the Shop by pet posters pass a region
// fixed to their 800 x 680 frame, since their animal group sits far from the origin.
// k scales every size in the filter (the posters' group units are close to 1px, so they use 1).
const crayon = (fid: string, spray: string, o: number, m: { warp: string; dots: string }, region = 'x="-25%" y="-25%" width="150%" height="150%"', k = 1) => `
  <filter id="${fid}" ${region} color-interpolation-filters="sRGB">
    <feImage href="${m.warp}" x="0" y="0" width="${128 / k}" height="${128 / k}" preserveAspectRatio="none"/><feTile result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="${4 / k}" xChannelSelector="R" yChannelSelector="G" result="wob"/>
    <feImage href="${m.dots}" x="0" y="0" width="${64 / k}" height="${64 / k}" preserveAspectRatio="none"/><feTile result="n"/>
    <feDisplacementMap in="wob" in2="n" scale="${2 / k}" xChannelSelector="R" yChannelSelector="G" result="rough"/>
    <feMorphology in="SourceAlpha" operator="dilate" radius="${6 / k}" result="fat"/>
    <feGaussianBlur in="fat" stdDeviation="${18 / k}" result="soft"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="na"/>
    <feComposite in="soft" in2="na" operator="arithmetic" k2="1.5" k3="1" k4="-1" result="v"/>
    <feComponentTransfer in="v"><feFuncA type="discrete" tableValues="0 ${o} ${o}"/></feComponentTransfer>
    <feOffset dx="${-6 / k}" dy="${9 / k}" result="dots"/>
    <feFlood flood-color="${spray}"/><feComposite in2="dots" operator="in" result="spray"/>
    <feMerge><feMergeNode in="spray"/><feMergeNode in="rough"/></feMerge>
  </filter>`;

const POSTER = 'filterUnits="userSpaceOnUse" x="0" y="0" width="800" height="680"';

export function installDefs() {
  if (document.getElementById("kz-defs")) return;
  const tex = noiseURL(), n = tex.toDataURL("image/png"), m = crayonMaps();
  // a lighter copy of the same crayon tile for CSS: the filled buttons and the page ground (var --kz-tex)
  const soft = document.createElement("canvas"); soft.width = soft.height = tex.width;
  const sg = soft.getContext("2d")!; sg.globalAlpha = 0.6; sg.drawImage(tex, 0, 0);
  document.documentElement.style.setProperty("--kz-tex", `url(${soft.toDataURL("image/png")})`);
  // the art's blue airbrush speckle as a CSS tile (var --kz-spray), for the CTA hover bloom
  const sp = document.createElement("canvas"); sp.width = sp.height = 96;
  const spg = sp.getContext("2d")!; spg.fillStyle = "#2F6BD8";
  for (let i = 0; i < 1500; i++) { spg.globalAlpha = 0.55 + Math.random() * 0.4; spg.fillRect(Math.floor(Math.random() * 96), Math.floor(Math.random() * 96), 1 + (Math.random() < 0.3 ? 1 : 0), 1 + (Math.random() < 0.3 ? 1 : 0)); }
  document.documentElement.style.setProperty("--kz-spray", `url(${sp.toDataURL("image/png")})`);
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<svg id="kz-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
      <pattern id="kz-grain" patternUnits="userSpaceOnUse" width="90" height="90"><image href="${n}" width="90" height="90"/></pattern>
      <pattern id="kz-grain-lg" patternUnits="userSpaceOnUse" width="240" height="240"><image href="${n}" width="240" height="240"/></pattern>
      <pattern id="kz-stip" patternUnits="userSpaceOnUse" width="5" height="5"><circle cx="1.2" cy="1.2" r=".9" fill="${C.navy}"/><circle cx="3.7" cy="3.6" r=".6" fill="${C.navy}"/></pattern>
      <pattern id="kz-stip-w" patternUnits="userSpaceOnUse" width="5" height="5"><circle cx="1.2" cy="1.2" r=".8" fill="#fff"/><circle cx="3.7" cy="3.6" r=".55" fill="#fff"/></pattern>
      <radialGradient id="kz-edge-g" cx=".5" cy=".42" r=".62"><stop offset=".6" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
      <linearGradient id="kz-low-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <mask id="kz-edge" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#kz-edge-g)"/></mask>
      <mask id="kz-low" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#kz-low-g)"/></mask>
      ${crayon("kz-crayon", "#2F6BD8", 0.7, m)}${crayon("kz-crayon-d", "#3D86E8", 0.9, m)}
      ${crayon("kz-crayon-poster", "#2F6BD8", 0.7, m, POSTER)}${crayon("kz-crayon-poster-d", "#3D86E8", 0.9, m, POSTER)}
      <filter id="kz-vision-dog"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter>
      <filter id="kz-vision-cat"><feColorMatrix type="matrix" values="0.45 0.45 0.1 0 0.04  0.45 0.45 0.1 0 0.04  0.1 0.25 0.65 0 0.06  0 0 0 1 0"/><feGaussianBlur stdDeviation="0.6"/></filter>
    </defs></svg>`,
  );
}

// One flat shape with its print treatment: grain always, stipple shading when asked.
type Paint = { grain?: number; stip?: "edge" | "low" | false; stipO?: number; light?: boolean; attrs?: string };
export function sh(d: string, fill: string, o: Paint = {}) {
  const g = o.grain ?? 0.55;
  const st = o.stip ?? false;
  return `<path d="${d}" fill="${fill}"${o.attrs ? " " + o.attrs : ""}/>` +
    (st ? `<path d="${d}" fill="url(#kz-stip${o.light ? "-w" : ""})" mask="url(#kz-${st})" opacity="${o.stipO ?? 0.7}"/>` : "") +
    (g ? `<path d="${d}" fill="url(#kz-grain)" opacity="${g}"/>` : "");
}
const circ = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ell = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
export { circ, ell };
const mirror = (d: string) => d.replace(/(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/g, (_m, a, b) => `${200 - +a} ${b}`);
// mirror works on absolute paths made of "x y" pairs only (all paths below that are mirrored follow this rule)

// Scalloped fur edge around an ellipse, for fluffy breeds.
function fluff(cx: number, cy: number, rx: number, ry: number, n: number, amp: number) {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    if (i === 0) { d += `M${x.toFixed(1)} ${y.toFixed(1)}`; continue; }
    const am = a - Math.PI / n;
    const qx = cx + Math.cos(am) * (rx + amp), qy = cy + Math.sin(am) * (ry + amp);
    d += `Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + "Z";
}

// ---------- The KUDLZ hound: geometry (viewBox 0 0 200 200, head centered) ----------
export const HOUND = {
  head: "M100 34 C140 34 164 60 164 96 C164 126 148 148 128 160 L72 160 C52 148 36 126 36 96 C36 60 60 34 100 34 Z",
  blaze: "M100 34 C82 34 66 40 56 52 C70 58 84 74 88 96 C90 108 94 114 100 114 C106 114 110 108 112 96 C114 80 112 52 100 34 Z",
  patch: "M128 70 C148 66 160 82 158 100 C156 116 140 120 130 114 C118 106 112 90 116 80 C118 74 122 71 128 70 Z",
  muzzle: "M100 112 C126 112 138 130 135 148 C132 166 117 176 100 176 C83 176 68 166 65 148 C62 130 74 112 100 112 Z",
  nose: "M100 124 C113 124 120 129 119 136 C117 144 109 150 100 150 C91 150 83 144 81 136 C80 129 87 124 100 124 Z",
  mouth: "M100 150 L100 157 M100 157 C94 164 85 164 80 158 M100 157 C106 164 115 164 120 158",
  tongue: "M90 160 C90 178 94 190 100 190 C106 190 110 178 110 160 Z",
  earFlop: "M58 50 C32 54 18 90 20 126 C22 158 36 174 50 170 C64 166 66 134 66 106 C66 80 70 58 58 50 Z",
  earPrick: "M58 70 C52 50 50 28 54 12 C70 20 86 36 92 50 C80 54 66 60 58 70 Z",
  earFold: "M56 48 C40 44 28 58 34 76 C40 72 54 64 70 58 C68 52 62 48 56 48 Z",
  earWide: "M58 50 C28 50 10 86 14 128 C18 166 38 180 54 172 C68 164 68 132 66 104 C64 78 70 58 58 50 Z",
  eyeL: [78, 94] as const,
  eyeR: [122, 94] as const,
  catHead: "M100 50 C146 50 170 78 168 112 C166 146 136 168 100 168 C64 168 34 146 32 112 C30 78 54 50 100 50 Z",
  catEar: "M42 86 C38 64 40 40 46 22 C62 32 80 46 90 58 C72 62 54 72 42 86 Z",
  catEarIn: "M50 74 C48 60 50 46 53 36 C62 42 72 52 78 58 C68 62 58 66 50 74 Z",
};

type Ear = "flop" | "prick" | "fold" | "wide";
export type DogLook = {
  coat: string; ear: Ear; earC: string; muzzleC?: string; blazeC?: string; patchC?: string;
  spots?: [number, number, number][]; fluffy?: boolean; brow?: string; tongue?: boolean; happy?: boolean; tilt?: number;
};
export type CatLook = { coat: string; ear?: string; eyeC?: string; stripes?: string; spots?: string; fluffy?: boolean; flat?: boolean; tuft?: boolean };

function eyes(happy = false, glint = true) {
  return [HOUND.eyeL, HOUND.eyeR].map(([x, y]) =>
    happy
      ? `<path d="M${x - 8} ${y + 2} Q${x} ${y - 8} ${x + 8} ${y + 2}" fill="none" stroke="${C.navy}" stroke-width="4.5" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="${y}" rx="7" ry="8.5" fill="${C.navy}"/>${glint ? `<circle cx="${x + 2.4}" cy="${y - 3}" r="2.4" fill="#fff"/>` : ""}`,
  ).join("");
}

export function catHead(l: CatLook, label = "") {
  const k = id("ch", l);
  const headD = l.fluffy ? fluff(100, 110, 70, 60, 26, 7) : HOUND.catHead;
  const ear = sh(HOUND.catEar, l.coat, { stip: "edge", stipO: 0.45 }) + sh(HOUND.catEarIn, l.ear ?? C.o300, { grain: 0.3 });
  const tuft = l.tuft ? `<path d="M46 22 l-4 -14 M46 22 l4 -12" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/>` : "";
  const ears = ear + tuft;
  const eyeC = l.eyeC ?? C.o400;
  const eye = (x: number) => `<path d="M${x - 13} 108 Q${x} ${l.flat ? 94 : 96} ${x + 13} 108 Q${x} ${l.flat ? 122 : 120} ${x - 13} 108 Z" fill="${eyeC}"/><ellipse cx="${x}" cy="108" rx="2.6" ry="8" fill="${C.navy}"/><circle cx="${x + 4}" cy="104" r="1.8" fill="#fff"/>`;
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${label}" class="art">
    <defs><clipPath id="${k}"><path d="${headD}"/></clipPath></defs>
    ${ears}<g transform="translate(200 0) scale(-1 1)">${ears}</g>
    ${sh(headD, l.coat, { stip: "edge", stipO: 0.5 })}
    <g clip-path="url(#${k})">
      ${l.stripes ? `<path d="M100 52 v22 M84 54 l4 18 M116 54 l-4 18 M36 110 h22 M36 126 l20 -6 M164 110 h-22 M164 126 l-20 -6" stroke="${l.stripes}" stroke-width="7" stroke-linecap="round"/>` : ""}
      ${l.spots ? [[70, 70, 7], [128, 72, 6], [52, 132, 6], [148, 130, 7], [100, 62, 5]].map(([x, y, r]) => sh(circ(x, y, r), l.spots!, { grain: 0.3 })).join("") : ""}
      ${sh(ell(100, 140, 30, 22), C.paper, { grain: 0.35 })}
    </g>
    ${eye(74)}${eye(126)}
    <path d="M92 128 h16 l-8 9 z" fill="${C.orange}"/>
    <path d="M100 137 c-4 6 -10 6 -13 2 M100 137 c4 6 10 6 13 2" fill="none" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/>
    <path d="M60 134 l-30 -4 M60 142 l-28 6 M140 134 l30 -4 M140 142 l28 6" stroke="${C.navy}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
  </svg>`;
}

// The KUDLZ hound itself (from the brand kit art): white coat, navy ear and spots, orange blaze.
export const KUDLZ_HOUND: DogLook = { coat: C.paper, ear: "flop", earC: C.navy, blazeC: C.orange, patchC: C.navy, spots: [[60, 120, 5], [146, 132, 4]], muzzleC: C.paper };

// ---------- Full figures and scenes ----------
// Side view hound, facing right (viewBox 0 0 240 170). Legs and tail are classed for CSS motion.
// Painted like the splash dog (public/loader): a lean pointer, white coat lit from above with cool blue in
// every underside, soft ink patches, an orange wash on the hip and face, jointed legs with toes, and a blue
// airbrush speckle on the ground instead of a shadow. Shading is gradients per shape (no live filter: it walks).
// "wp-" defs are shared with walkPair; identical copies on one page are harmless.
const WP_DEFS = (() => {
  // speckle tile: fixed pseudo-random dots, so server and browser draw the same thing
  let s = 7, dots = "";
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) dots += `<rect x="${(rnd() * 24).toFixed(1)}" y="${(rnd() * 24).toFixed(1)}" width="${rnd() < 0.3 ? 1.6 : 1}" height="${rnd() < 0.3 ? 1.6 : 1}"/>`;
  return `<defs>
    <linearGradient id="wp-coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#EEF3FC"/><stop offset="1" stop-color="#9DBBEA"/></linearGradient>
    <linearGradient id="wp-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3DFF4"/><stop offset="1" stop-color="#7E9FD6"/></linearGradient>
    <linearGradient id="wp-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23295C"/><stop offset="1" stop-color="#05061F"/></linearGradient>
    <linearGradient id="wp-org" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA552" stop-opacity=".95"/><stop offset="1" stop-color="#E86400" stop-opacity=".9"/></linearGradient>
    <linearGradient id="wp-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C88A5F"/><stop offset="1" stop-color="#94593A"/></linearGradient>
    <linearGradient id="wp-cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#F1F4FB"/><stop offset="1" stop-color="#B4C9EE"/></linearGradient>
    <linearGradient id="wp-pant" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A0D52"/><stop offset=".6" stop-color="#1B1F80"/><stop offset="1" stop-color="#080A45"/></linearGradient>
    <pattern id="wp-spk" patternUnits="userSpaceOnUse" width="24" height="24" fill="#2F6BD8">${dots}</pattern>
    <radialGradient id="wp-fade-g"><stop offset=".2" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="wp-fade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#wp-fade-g)"/></mask>
  </defs>`;
})();
const spray = (cx: number, cy: number, rx: number, ry: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#wp-spk)" mask="url(#wp-fade)" opacity=".85"/>`;

export function walkingHound(collarC = C.orange, nearLeg = C.paper) {
  const coat = (d: string, far = false) => sh(d, far ? "url(#wp-far)" : "url(#wp-coat)", { grain: 0.45 });
  const toes = (x: number) => `<path d="M${x} 147 v4 M${x + 4} 147 v4" stroke="#7E9FD6" stroke-width="1.2" stroke-linecap="round"/>`;
  // a straight foreleg with a paw, and a hind leg with a real hock (thigh, then the angled shank)
  const fore = (x: number, far: boolean, c = far ? "" : nearLeg) => `${coat(`M${x - 8} 90 C${x - 10} 108 ${x - 6} 124 ${x - 6} 140 L${x - 6} 146 C${x - 6} 150 ${x - 4} 152 ${x + 2} 152 L${x + 10} 152 C${x + 12} 150 ${x + 10} 146 ${x + 6} 145 L${x + 4} 138 C${x + 4} 122 ${x + 6} 106 ${x + 8} 92 Z`, far)}${c === C.orange ? sh(`M${x - 7} 120 L${x + 5} 120 L${x + 4} 138 L${x - 6} 140 Z`, "url(#wp-org)", { grain: 0.4 }) : ""}${far ? "" : toes(x)}`;
  const hind = (x: number, far: boolean) => `${coat(`M${x - 14} 80 C${x - 20} 96 ${x - 12} 110 ${x} 116 C${x + 2} 124 ${x - 2} 136 ${x - 4} 146 C${x - 4} 150 ${x - 2} 152 ${x + 4} 152 L${x + 12} 152 C${x + 14} 150 ${x + 12} 146 ${x + 8} 145 L${x + 8} 138 C${x + 10} 126 ${x + 14} 114 ${x + 12} 104 C${x + 12} 92 ${x + 6} 82 ${x - 4} 78 Z`, far)}${far ? "" : toes(x)}`;
  return `<svg viewBox="0 0 240 170" class="art walker" role="img" aria-label="The KUDLZ hound out on a walk">${WP_DEFS}
    ${spray(118, 154, 82, 7)}
    <g class="leg l1" style="transform-origin:62px 90px">${hind(62, true)}</g>
    <g class="leg l3" style="transform-origin:150px 92px">${fore(150, true)}</g>
    <g class="tail" style="transform-origin:62px 66px">${coat("M64 60 C48 58 36 46 33 27 C32 22 37 21 38 26 C42 42 52 54 66 70 Z")}${sh("M60 60 C52 57 46 52 42 45 L39 37 C43 46 50 55 64 68 Z", "url(#wp-org)", { grain: 0.4 })}</g>
    ${coat("M58 66 C70 54 110 54 150 56 C164 56 172 52 178 42 L200 56 C196 66 190 74 186 82 C188 98 176 110 160 110 C140 108 124 98 108 98 C90 98 76 106 64 104 C50 100 46 80 58 66 Z")}
    ${sh(ell(76, 78, 16, 14), "url(#wp-org)", { grain: 0.5, attrs: 'opacity=".8"' })}
    ${sh(ell(104, 66, 17, 11), "url(#wp-ink)", { grain: 0.5 })}${sh(ell(136, 82, 8, 7), "url(#wp-ink)", { grain: 0.5 })}${sh(ell(80, 84, 6, 5), "url(#wp-ink)", { grain: 0.5 })}
    <path d="M70 102 C90 96 120 96 150 108" stroke="#9DBBEA" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>
    <g class="leg l2" style="transform-origin:74px 90px">${hind(74, false)}</g>
    <g class="leg l4" style="transform-origin:164px 92px">${fore(164, false)}</g>
    <path d="M178 66 C184 76 194 78 202 70" stroke="${collarC}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g class="whead" style="transform-origin:186px 56px">
      ${coat("M180 40 C180 24 194 16 208 20 C216 22 220 30 228 36 C236 40 238 50 232 54 C224 58 210 56 200 60 C188 62 180 54 180 40 Z")}
      ${sh("M200 21 C210 20 218 27 222 34 C214 40 206 40 200 34 C198 30 198 25 200 21 Z", "url(#wp-org)", { grain: 0.45 })}
      ${sh(ell(233, 47, 5, 4.4), "url(#wp-ink)", { grain: 0 })}<circle cx="232" cy="45.6" r="1.2" fill="#fff" opacity=".6"/>
      <path d="M216 56 q8 3 15 -1" stroke="#23295C" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <ellipse cx="208" cy="35" rx="3" ry="3.4" fill="#05061F"/><circle cx="209" cy="34" r="1" fill="#fff"/>
      <g class="wear" style="transform-origin:192px 26px">${sh("M192 24 C178 26 172 44 176 62 C178 72 188 72 190 62 C192 50 200 34 192 24 Z", "url(#wp-ink)", { grain: 0.5 })}</g>
    </g>
  </svg>`;
}

// The hound and its person on the evening walk (viewBox 0 0 400 260): the leash runs from her hand to his
// collar; her legs and free arm swing with his step (CSS: .walking .pleg / .parm). He is walkingHound, nested in.
export function walkPair() {
  // real proportions (head about 1/7.5 of her height), a jointed arm holding the leash, a kurta lit from above
  // with blue in its folds, a dupatta across it, tapered trousers and shoes. Same .pleg / .parm motion hooks.
  const leg = (cls: string, x: number) => `<g class="pleg ${cls}" style="transform-origin:${x + 6}px 150px">${sh(`M${x} 148 L${x + 13} 148 L${x + 12} 196 L${x + 11} 238 L${x + 2} 238 L${x + 1} 196 Z`, "url(#wp-pant)", { grain: 0.4 })}${sh(`M${x - 1} 236 L${x + 12} 236 C${x + 19} 236 ${x + 23} 240 ${x + 23} 244 L${x + 23} 247 L${x - 1} 247 Z`, C.o600, { grain: 0.4 })}</g>`;
  return `<svg viewBox="0 0 400 260" class="art walkpair" role="img" aria-label="The KUDLZ hound out on a walk with its person">${WP_DEFS}
    ${spray(104, 249, 52, 6)}
    ${leg("p1", 88)}
    <g class="parm" style="transform-origin:94px 74px"><path d="M94 76 C90 96 86 112 84 130" stroke="url(#wp-skin)" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="84" cy="132" r="4.6" fill="#94593A"/><path d="M94 74 L91 92" stroke="url(#wp-cloth)" stroke-width="12" stroke-linecap="round"/></g>
    ${leg("p2", 100)}
    ${sh("M92 68 C98 65 110 65 116 68 C121 72 122 84 120 96 L128 156 C114 162 92 162 78 156 L86 96 C84 84 86 72 92 68 Z", "url(#wp-cloth)", { grain: 0.4 })}
    <path d="M100 110 L96 156 M112 112 L118 154" stroke="#B4C9EE" stroke-width="2" opacity=".7" stroke-linecap="round"/>
    <path d="M94 70 C102 96 112 116 124 150" stroke="url(#wp-org)" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M114 76 C118 92 121 102 127 108 C134 116 142 124 150 130" stroke="url(#wp-skin)" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M113 72 L118 92" stroke="url(#wp-cloth)" stroke-width="12" stroke-linecap="round"/>
    ${sh("M100 54 L109 54 L110 68 L100 68 Z", "url(#wp-skin)", { grain: 0.3 })}
    ${sh("M92 44 C92 30 102 26 110 28 C116 30 118 36 118 40 L122 46 L118 48 C118 54 114 60 106 60 C98 60 92 54 92 44 Z", "url(#wp-skin)", { grain: 0.35 })}
    ${sh("M90 44 C88 30 98 24 108 26 C114 27 117 31 117 35 C110 32 102 34 98 42 C97 48 96 52 94 55 C91 52 90 48 90 44 Z", "url(#wp-ink)", { grain: 0.45 })}${sh(circ(89, 31, 7), "url(#wp-ink)", { grain: 0.45 })}
    <ellipse cx="100" cy="45" rx="2.2" ry="3" fill="#94593A"/><circle cx="111.5" cy="41" r="1.5" fill="#05061F"/><path d="M111 52 q3 1.6 6 -.6" stroke="#6B3A22" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <path class="leash" d="M150 132 Q236 214 330 180" stroke="${C.navy}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="150" cy="131" r="4.8" fill="#94593A"/>
    <svg class="walker" x="168" y="120" width="200" height="141.7" viewBox="0 0 240 170" overflow="visible">${walkingHound(C.orange, C.paper).replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")}</svg>
  </svg>`;
}
// hound head as raw shapes for embedding inside another svg (no outer <svg>)
function houndInline(happy = true) {
  const l = KUDLZ_HOUND;
  return `${sh(HOUND.earFlop, l.earC, { grain: 0.4 })}${sh(mirror(HOUND.earFlop), l.earC, { grain: 0.4 })}
    ${sh(HOUND.head, l.coat, { stip: "edge", stipO: 0.55 })}${sh(HOUND.blaze, C.orange, { grain: 0.4 })}
    ${eyes(happy)}${sh(HOUND.muzzle, C.paper, { stip: "low", stipO: 0.4 })}${sh(HOUND.nose, C.navy, { grain: 0.4 })}
    <path d="${HOUND.mouth}" fill="none" stroke="${C.navy}" stroke-width="3.6" stroke-linecap="round"/>`;
}

// Small flat icons for the Charwaha ecosystem (viewBox 0 0 64 64).
export const ECO_ART: Record<string, string> = {
  KUDLZ: `<svg viewBox="0 0 200 200" class="art">${houndInline()}</svg>`,
  "Charwaha Aquatics": `<svg viewBox="0 0 64 64" class="art">${sh("M8 32 C18 16 40 16 50 32 C40 48 18 48 8 32 Z", C.orange)}${sh("M48 32 L60 22 L60 42 Z", C.o400)}<circle cx="20" cy="29" r="3" fill="${C.navy}"/></svg>`,
  "Charwaha Poultry": `<svg viewBox="0 0 64 64" class="art">${sh(ell(32, 38, 20, 17), C.paper, { stip: "edge" })}${sh("M24 16 q4 -8 8 0 q4 -8 8 0 v6 h-16z", C.orange)}${sh("M50 34 l10 4 -10 4z", C.o400)}<circle cx="40" cy="32" r="2.6" fill="${C.navy}"/></svg>`,
  "Charwaha Cattle": `<svg viewBox="0 0 64 64" class="art"><path d="M10 14 q6 10 14 9 M54 14 q-6 10 -14 9" stroke="${C.o600}" stroke-width="4" fill="none" stroke-linecap="round"/>${sh("M18 22 C22 18 42 18 46 22 C50 34 46 50 32 54 C18 50 14 34 18 22 Z", C.paper, { stip: "edge" })}${sh(ell(32, 46, 10, 7), C.o300)}${sh(circ(24, 28, 5), C.navy, { grain: 0.3 })}</svg>`,
  "Community Welfare": `<svg viewBox="0 0 64 64" class="art">${sh("M32 54 C14 42 6 30 12 20 C18 10 30 14 32 22 C34 14 46 10 52 20 C58 30 50 42 32 54 Z", C.orange)}</svg>`,
  "Knowledge & Vets": `<svg viewBox="0 0 64 64" class="art">${sh("M12 14 h40 v36 h-40z", C.paper, { stip: "edge" })}${sh("M28 22 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8z", C.orange)}</svg>`,
};
