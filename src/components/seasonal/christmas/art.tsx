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

const SPARKS: [number, number, number, number][] = [
  // x, y, size, delay(s): stardust left behind the runners
  [118, 176, 7, 0], [92, 160, 5, .35], [70, 184, 6, .7], [48, 166, 4, .2], [30, 150, 5, .9], [12, 178, 3.5, .5],
  [104, 196, 4, 1.1], [60, 140, 3.5, 1.3], [24, 196, 3, .15], [84, 204, 3, .8],
]
const star4 = (x: number, y: number, r: number) =>
  `M${x} ${y - r}C${x + r * .18} ${y - r * .18} ${x + r * .18} ${y - r * .18} ${x + r} ${y}C${x + r * .18} ${y + r * .18} ${x + r * .18} ${y + r * .18} ${x} ${y + r}C${x - r * .18} ${y + r * .18} ${x - r * .18} ${y + r * .18} ${x - r} ${y}C${x - r * .18} ${y - r * .18} ${x - r * .18} ${y - r * .18} ${x} ${y - r}Z`

/** A reindeer mid-leap, facing right. Origin at the middle of its back; the harness ring (reins) is at (18, -8). */
function Reindeer({ x, y, scale = 1, rudolph, delay = 0 }: { x: number; y: number; scale?: number; rudolph?: boolean; delay?: number }) {
  const far = "#9A5A24", hoof = "#3A2414"
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={s.deer} style={{ animationDelay: `${-delay}s` }}>
        {/* far legs (darker), then near legs */}
        <g className={s.legB} style={{ animationDelay: `${-delay - .22}s` }}>
          <path d="M-30 2C-38 12-50 20-64 24" stroke={far} strokeWidth="8" strokeLinecap="round" fill="none" /><ellipse cx="-67" cy="25" rx="4.5" ry="3.5" fill={hoof} />
        </g>
        <g className={s.legF} style={{ animationDelay: `${-delay - .22}s` }}>
          <path d="M22 4C30 14 40 18 54 12" stroke={far} strokeWidth="7" strokeLinecap="round" fill="none" /><ellipse cx="57" cy="11" rx="4.2" ry="3.3" fill={hoof} />
        </g>
        <path d="M-46-10c-6-4-10-2-12 2 4 2 8 3 12 2z" fill={C.paper} />
        <path d="M-44-6C-46-20-22-25 2-23 20-22 34-17 38-5 40 8 28 16 6 16-18 17-42 12-44-6z" fill={C.fawn} />
        <path d="M-30 8c14 6 36 6 52 0-6 8-44 10-52 0z" fill={C.fawnLight} />
        <path d="M-40-12c12-8 34-10 50-6" stroke={C.fawnLight} strokeWidth="3" strokeLinecap="round" fill="none" opacity=".5" />
        <g className={s.legB} style={{ animationDelay: `${-delay}s` }}>
          <path d="M-24 4C-32 16-46 26-60 30" stroke={C.fawn} strokeWidth="9" strokeLinecap="round" fill="none" /><ellipse cx="-63" cy="31" rx="5" ry="3.8" fill={hoof} />
        </g>
        <g className={s.legF} style={{ animationDelay: `${-delay}s` }}>
          <path d="M26 6C34 18 46 24 60 20" stroke={C.fawn} strokeWidth="8" strokeLinecap="round" fill="none" /><ellipse cx="63" cy="19" rx="4.6" ry="3.6" fill={hoof} />
        </g>
        {/* neck and head */}
        <path d="M20-14C28-30 36-42 44-50l15 8C51-30 43-18 36-4z" fill={C.fawn} />
        <path d="M30-14c4-10 8-18 14-26" stroke={C.fawnLight} strokeWidth="5" strokeLinecap="round" fill="none" opacity=".7" />
        <g className={s.deerHead} style={{ animationDelay: `${-delay}s` }}>
          <g fill="none" stroke={C.antler} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M48-58c-2-12-8-20-17-24M42-70l-9 1M38-76l-1-9" /><path d="M56-58c2-13 8-21 17-25M63-71l9-1M67-77l1-9" />
          </g>
          <path d="M40-56c-8-6-14-4-16-1 6 3 11 4 16 3z" fill={C.fawn} /><path d="M38-56c-5-3-9-3-11-1 4 2 7 2 11 1z" fill={C.fawnLight} />
          <ellipse cx="54" cy="-49" rx="15" ry="11" fill={C.fawn} transform="rotate(-14 54 -49)" />
          <ellipse cx="69" cy="-43" rx="10" ry="7.5" fill={C.fawnLight} transform="rotate(-10 69 -43)" />
          <path d="M51-52q3-4 6 0" stroke={C.navy} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M66-37q4 3 8-1" stroke={C.antler} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <circle cx="58" cy="-44" r="3.2" fill={C.berry} opacity=".35" />
          {rudolph && <circle className={s.nose} cx="79" cy="-45" r="11" fill={C.berry} opacity=".35" />}
          <circle cx="79" cy="-45" r={rudolph ? 5.6 : 4.4} fill={rudolph ? C.berry : "#3A2414"} />
          <circle cx="77.5" cy="-46.5" r="1.4" fill={C.paper} opacity=".7" />
        </g>
        {/* harness and bells */}
        <path d="M14-18C18-6 18 6 12 16" stroke={C.navy} strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M28-20c6 4 10 6 16 6" stroke={C.navy} strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <g fill={C.o300}><circle cx="16" cy="-6" r="4" /><circle cx="15" cy="4" r="3.6" /><circle cx="36" cy="-16" r="3.4" /></g>
        <g fill={C.o600}><path d="M14-5h4M13 5h4M34-15h4" stroke={C.o600} strokeWidth="1.2" /></g>
      </g>
    </g>
  )
}

/** Santa in a KUDLZ sleigh (a sack of gifts, a bone and a fish toy) behind three reindeer led by a glowing nose, trailing stardust. Flies right. */
export function SantaSleigh({ className }: { className?: string }) {
  const hand: [number, number] = [336, 80]
  // harness rings (deer origin + (18,-8)·scale), with the head bob kept small enough for straight reins
  const deer: [number, number, number, number, boolean][] = [[452, 150, .86, 0, false], [578, 130, .92, .3, false], [706, 108, 1, .6, true]]
  return (
    <svg className={className} viewBox="0 0 800 240" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="kzx-dust" x1="1" x2="0"><stop offset="0" stopColor={C.o300} stopOpacity=".75" /><stop offset="1" stopColor={C.o300} stopOpacity="0" /></linearGradient>
      </defs>
      {/* stardust */}
      <path d="M150 182C110 186 60 178 0 158c50 24 104 34 150 32z" fill="url(#kzx-dust)" className={s.dust} />
      <path d="M150 170C116 168 72 156 30 136c40 22 86 36 120 40z" fill="url(#kzx-dust)" opacity=".5" className={s.dust} />
      {SPARKS.map(([x, y, r, d], i) => <path key={i} className={s.spark} style={{ animationDelay: `${d}s` }} d={star4(x, y, r)} fill={i % 3 ? C.o300 : C.paper} />)}
      {/* reins: one line from Santa's hand through each harness, slack between */}
      <path d={deer.reduce((d, [x, y, sc], i) => {
        const [px, py] = i ? [deer[i - 1][0] + 18 * deer[i - 1][2], deer[i - 1][1] - 8 * deer[i - 1][2]] : hand
        const [qx, qy] = [x + 18 * sc, y - 8 * sc]
        return `${d} Q${(px + qx) / 2} ${Math.max(py, qy) + 10} ${qx} ${qy}`
      }, `M${hand[0]} ${hand[1]}`)} fill="none" stroke={C.navy} strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
      {deer.map(([x, y, sc, d, r]) => <Reindeer key={x} x={x} y={y} scale={sc} delay={d} rudolph={r} />)}
      <g className={s.sleighBody}>
        {/* runners */}
        <path d="M120 200h180c26 0 36-22 22-34-8-6-18-2-16 6" stroke={C.o300} strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M156 178v22M268 178v22" stroke={C.o300} strokeWidth="5" strokeLinecap="round" />
        {/* sack and gifts */}
        <path d="M144 98c-6-30 10-50 34-52 26-2 40 18 34 50z" fill={C.fawnLight} />
        <path d="M160 52c8 6 22 6 32 0" stroke={C.fawn} strokeWidth="4" strokeLinecap="round" fill="none" />
        <rect x="150" y="30" width="30" height="26" rx="4" fill={C.orange} transform="rotate(-10 165 43)" /><rect x="161" y="29" width="7" height="27" fill={C.navy} transform="rotate(-10 165 43)" />
        <path d="M163 30c-6-8-14-8-13-3 1 4 7 4 13 3zm0 0c6-8 14-8 13-3-1 4-7 4-13 3z" fill={C.navy} transform="rotate(-10 165 43)" />
        <rect x="184" y="38" width="24" height="22" rx="4" fill={C.sky} transform="rotate(8 196 49)" /><rect x="193" y="38" width="6" height="22" fill={C.berry} transform="rotate(8 196 49)" />
        <g transform="rotate(-30 140 60)"><rect x="128" y="56" width="26" height="8" rx="4" fill={C.paper} /><circle cx="128" cy="56" r="5" fill={C.paper} /><circle cx="128" cy="64" r="5" fill={C.paper} /><circle cx="154" cy="56" r="5" fill={C.paper} /><circle cx="154" cy="64" r="5" fill={C.paper} /></g>
        {/* Santa */}
        <path d="M244 92c-4-24 10-40 30-40 22 0 34 16 32 38z" fill={C.berry} />
        <circle cx="272" cy="38" r="17" fill={C.skin} />
        <path d="M254 40c0 22 10 34 20 34s20-12 20-32c-6 6-12 8-20 8s-14-4-20-10z" fill={C.paper} />
        <path d="M262 44c4-4 9-4 12 0 3-4 8-4 12 0" stroke={C.paper} strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="286" cy="36" r="4.4" fill={C.berry} opacity=".35" />
        <path d="M276 31q4-4 8 0" stroke={C.navy} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <circle cx="292" cy="38" r="4" fill={C.skin} /><circle cx="292" cy="38" r="2.2" fill="#E9A985" />
        <path d="M254 26c0-18 14-28 30-26 10 1 16 8 18 16-16-6-34-2-48 10z" fill={C.berry} />
        <g className={s.santaHatTip}><path d="M258 10c-12-8-26-4-32 8" stroke={C.berry} strokeWidth="10" strokeLinecap="round" fill="none" /><circle cx="224" cy="20" r="7" fill={C.paper} /></g>
        <rect x="250" y="18" width="54" height="11" rx="5.5" fill={C.paper} transform="rotate(-10 277 23)" />
        {/* sleigh body: high scrolled back, curled front, KUDLZ orange trim */}
        <path d="M112 92c-6-20 6-34 22-30 8 2 12 10 10 18l12 14h150c16 0 26-14 40-16 14-2 20 10 14 22l-22 44c-6 12-18 18-32 18H150c-20 0-34-12-38-32z" fill={C.navy} stroke={C.o300} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M144 80l12 14h150c16 0 26-14 40-16" stroke={C.orange} strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M122 90c-4-12 4-20 12-18 6 1 8 8 4 12" stroke={C.o300} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M150 132q20-16 40 0t40 0 40 0 40 0" stroke={C.o300} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M160 116h130" stroke={C.navy2} strokeWidth="2" strokeLinecap="round" />
        <circle cx="352" cy="96" r="5" fill={C.o300} />
        {/* Santa's arm over the dashboard, holding the reins */}
        <path d={`M292 70c14 0 28 4 ${hand[0] - 292} ${hand[1] - 70}`} stroke={C.berry} strokeWidth="13" strokeLinecap="round" fill="none" />
        <path d={`M${hand[0] - 9} ${hand[1] - 4}l4 9`} stroke={C.paper} strokeWidth="6" strokeLinecap="round" />
        <circle cx={hand[0]} cy={hand[1]} r="7.5" fill={C.navy} />
      </g>
    </svg>
  )
}
