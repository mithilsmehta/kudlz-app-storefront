/**
 * Inline Christmas artwork: only the pieces that animate internally (tree
 * lights, reindeer legs). Static artwork is in public/seasonal/christmas/*.svg
 * and loads lazily as <img>. Brand palette first; berry and pine are accents.
 */
import { s } from "./styles"

export const C = {
  navy: "#00025A", navy2: "#1B1F80", orange: "#FF7B00", o600: "#E56A00", o400: "#FF9A3D", o300: "#FFB870", o100: "#FFD8B0",
  sky: "#9CC3FF", paper: "#FFFDF8", berry: "#D9364A", berryDark: "#A8243A", pine: "#1E6B52", pine2: "#2F8A68", pineDark: "#144A39",
  fawn: "#C0732F", fawnLight: "#EDBB86", antler: "#7A4A22", skin: "#F4C7A1",
}

export const ASSET = (name: string) => `/seasonal/christmas/${name}.svg`

/** Decorated tree; `.tl` lights twinkle in sequence, the star glows. */
export function ChristmasTree({ className }: { className?: string }) {
  const lights: [number, number, string][] = [
    [62, 210, C.o300], [96, 218, C.sky], [132, 212, C.paper], [160, 204, C.o400],
    [70, 160, C.sky], [100, 166, C.o300], [130, 158, C.paper],
    [82, 112, C.o400], [114, 116, C.sky], [100, 72, C.paper],
    [44, 222, C.paper], [150, 168, C.o300], [58, 168, C.o400],
  ]
  const baubles: [number, number, number, string][] = [
    [50, 200, 7, C.orange], [118, 196, 8, C.navy], [168, 222, 7, C.sky], [86, 190, 6, C.berry],
    [80, 146, 7, C.navy], [124, 142, 7, C.orange], [60, 140, 5, C.sky],
    [98, 100, 6, C.orange], [120, 96, 5, C.navy], [86, 60, 5, C.sky],
  ]
  return (
    <svg className={className} viewBox="0 0 200 272" aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="262" rx="78" ry="8" fill={C.navy} opacity=".1" />
      <rect x="89" y="226" width="22" height="22" rx="3" fill={C.navy2} />
      <path d="M68 242h64l-6 24H74z" fill={C.orange} /><path d="M66 238h68v10H66z" fill={C.o600} />
      <g>
        <path d="M100 118 186 232q-22-8-43 2-21-10-43 0-22-10-43 0-21-10-43-2z" fill={C.pineDark} />
        <path d="M100 118 186 232q-22-8-43 2-21-10-43 0z" fill="#103B2D" opacity=".45" />
        <path d="M100 82 166 176q-17-8-33 2-17-10-33 0-16-10-33 0-16-10-33-2z" fill={C.pine} />
        <path d="M100 82 166 176q-17-8-33 2-17-10-33 0z" fill={C.pineDark} opacity=".5" />
        <path d="M100 48 148 124q-12-7-24 2-12-9-24 0-12-9-24 0-12-9-24-2z" fill={C.pine2} />
        <path d="M100 48 148 124q-12-7-24 2-12-9-24 0z" fill={C.pine} opacity=".55" />
        <path d="M100 22 130 76q-8-6-15 1-8-7-15 0-7-7-15 0-7-7-15-1z" fill="#3FA37C" />
        <path d="M100 22 130 76q-8-6-15 1-8-7-15 0z" fill={C.pine2} opacity=".6" />
      </g>
      <g fill="none" stroke={C.o300} strokeWidth="3" strokeLinecap="round" opacity=".95">
        <path d="M34 206q66 30 138-8" /><path d="M52 154q50 22 98-10" /><path d="M72 104q30 14 58-6" />
      </g>
      {baubles.map(([x, y, r, fill], i) => (
        <g key={i}><circle cx={x} cy={y} r={r} fill={fill} /><circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill={C.paper} opacity=".45" /></g>
      ))}
      {lights.map(([x, y, fill], i) => (
        <circle key={i} className={s.tl} style={{ animationDelay: `${(i % 5) * 0.5}s` }} cx={x} cy={y} r="3.4" fill={fill} />
      ))}
      <g className={s.tstar}>
        <circle cx="100" cy="18" r="17" fill={C.o300} opacity=".35" />
        <path d="m100 2 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill={C.orange} />
        <path d="m100 8 2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9z" fill={C.o300} />
      </g>
    </svg>
  )
}

function Reindeer({ x, y, scale = 1, glowNose }: { x: number; y: number; scale?: number; glowNose?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={s.legB}>
        <path d="M-30 6-46 38l7 3 15-32z" fill={C.fawn} /><path d="M-20 8-30 42l7 2 9-34z" fill="#A9632A" />
      </g>
      <g className={s.legF}>
        <path d="m24 6 20 28-6 4-19-27z" fill={C.fawn} /><path d="m32 4 26 22-5 5-25-21z" fill="#A9632A" />
      </g>
      <ellipse cx="-40" cy="-9" rx="7" ry="5" fill={C.fawnLight} />
      <ellipse cx="0" cy="0" rx="40" ry="17" fill={C.fawn} />
      <ellipse cx="2" cy="8" rx="28" ry="7" fill={C.fawnLight} />
      <path d="M22-6c10-14 16-24 20-32l14 6c-6 12-14 24-22 34z" fill={C.fawn} />
      <g fill="none" stroke={C.antler} strokeWidth="4" strokeLinecap="round">
        <path d="M48-50c-4-14-10-20-18-24M42-62l-10-2M41-68l2-10" />
        <path d="M55-52c2-14 8-20 16-24M59-64l10-4M63-70v-10" />
      </g>
      <ellipse cx="44" cy="-46" rx="7" ry="3.5" fill="#A9632A" transform="rotate(-30 44 -46)" />
      <ellipse cx="56" cy="-40" rx="15" ry="10" fill={C.fawn} transform="rotate(-12 56 -40)" />
      <ellipse cx="68" cy="-36" rx="9" ry="7" fill={C.fawnLight} />
      <circle cx="55" cy="-44" r="2.2" fill={C.navy} />
      {glowNose && <circle className={s.nose} cx="77" cy="-37" r="9" fill={C.orange} opacity=".35" />}
      <circle cx="77" cy="-37" r="4.6" fill={glowNose ? C.orange : C.navy2} />
      <path d="M16-12c6 8 8 18 6 28" stroke={C.navy} strokeWidth="6" strokeLinecap="round" fill="none" />
      <circle cx="21" cy="2" r="4.5" fill={C.o300} /><circle cx="22" cy="13" r="4" fill={C.o300} />
    </g>
  )
}

/** Santa, sleigh (gifts, a bone, a fish toy, yarn) and two reindeer, flying right. */
export function SantaSleigh({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 590 200" aria-hidden="true" focusable="false">
      <g className={s.trail}>
        {[[6, 120, 6], [30, 104, 4], [52, 128, 5], [-8, 96, 3.5]].map(([x, y, r], i) => (
          <path key={i} d={`M${x} ${y - r * 2}l${r * 0.5} ${r * 1.4} ${r * 1.5} ${r * 0.6}-${r * 1.5} ${r * 0.6}-${r * 0.5} ${r * 1.4}-${r * 0.5}-${r * 1.4}-${r * 1.5}-${r * 0.6} ${r * 1.5}-${r * 0.6}z`} fill={i % 2 ? C.sky : C.o300} />
        ))}
      </g>
      <path d="M232 98q90-24 144 22M232 98q150-56 274 16" fill="none" stroke={C.navy} strokeWidth="2.2" opacity=".55" />
      <Reindeer x={378} y={128} scale={0.88} />
      <Reindeer x={508} y={118} glowNose />
      <g transform="translate(40 52)">
        {/* load: gifts, bone, fish toy, yarn */}
        <rect x="18" y="-6" width="42" height="36" rx="5" fill={C.orange} /><rect x="35" y="-6" width="8" height="36" fill={C.navy} />
        <path d="M39-6c-8-10-20-10-18-3 1 5 10 5 18 3zm0 0c8-10 20-10 18-3-1 5-10 5-18 3z" fill={C.navy} />
        <rect x="56" y="4" width="34" height="28" rx="5" fill={C.sky} /><rect x="70" y="4" width="7" height="28" fill={C.berry} />
        <g transform="rotate(-28 14 8)"><rect x="-2" y="2" width="30" height="10" rx="5" fill={C.paper} /><circle cx="-2" cy="2" r="6" fill={C.paper} /><circle cx="-2" cy="12" r="6" fill={C.paper} /><circle cx="28" cy="2" r="6" fill={C.paper} /><circle cx="28" cy="12" r="6" fill={C.paper} /></g>
        <circle cx="96" cy="26" r="11" fill={C.o300} /><path d="M86 22q10-4 20 2M87 30q9 4 18-2" stroke={C.o600} strokeWidth="2" fill="none" />
        {/* sleigh body */}
        <path d="M0 30c0-14 8-22 20-18l40 14h110c20 0 30 12 26 28l-6 20c-2 6-8 8-14 8H24C12 82 4 74 2 62z" fill={C.navy} />
        <path d="M20 12l40 14h110" stroke={C.orange} strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M34 50q16-14 32 0t32 0 32 0 32 0" stroke={C.o300} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M10 96h184c18 0 22-14 12-20" stroke={C.o300} strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M40 82v14M160 82v14" stroke={C.o300} strokeWidth="4" />
        {/* Santa */}
        <ellipse cx="124" cy="14" rx="32" ry="26" fill={C.berry} />
        <rect x="94" y="18" width="60" height="9" rx="3" fill={C.navy} /><rect x="118" y="17" width="12" height="11" rx="2" fill={C.o300} />
        <path d="M150 4q22 6 34 14" stroke={C.berry} strokeWidth="13" strokeLinecap="round" />
        <circle cx="186" cy="20" r="7" fill={C.navy} />
        <circle cx="130" cy="-22" r="14" fill={C.skin} />
        <path d="M114-20c0 22 10 32 18 32s18-10 18-30c-6 6-12 8-18 8s-12-4-18-10z" fill={C.paper} />
        <ellipse cx="136" cy="-18" rx="6" ry="3" fill={C.paper} />
        <circle cx="138" cy="-26" r="2" fill={C.navy} />
        <path d="M114-30c2-16 14-24 28-22 8 1 14 6 16 12-16-4-30 0-44 10z" fill={C.berry} />
        <path d="M118-44c-12-4-22 2-26 12" stroke={C.berry} strokeWidth="9" strokeLinecap="round" fill="none" />
        <circle cx="90" cy="-30" r="6" fill={C.paper} />
        <rect x="110" y="-34" width="48" height="9" rx="4.5" fill={C.paper} transform="rotate(-8 134 -30)" />
      </g>
    </svg>
  )
}
