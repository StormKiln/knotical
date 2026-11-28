import { useId, type ReactNode } from 'react'
import { BAND_ORDER, CLOUD, CLOUD_BANDS, CLOUDS, type CloudId } from '../content/clouds'
import '../clouds.css'

/**
 * The cloud atlas (#212): one hand-drawn sky with every cloud of the Section V deck's chart (slide 11) at its height,
 * the band lines at about 2000 m (6500 ft) and 7000 m (23,000 ft). Clouds are drawn from seeded scalloped outlines with
 * a soft pencil line, so every render looks the same. viewBox 0 0 880 600.
 */

export const SKY_W = 880
export const SKY_H = 600
/** the band lines, and the sea */
export const Y_HIGH = 210
export const Y_LOW = 390
export const Y_SEA = 556

/** Where each cloud sits: its box (for highlights and close-up crops), its label pin, and its name tag. */
export const SKY_LAYOUT: Record<CloudId, { box: [number, number, number, number]; pin: { x: number; y: number; dir: 1 | -1 }; tag: [number, number] }> = {
  cirrocumulus: { box: [110, 78, 170, 72], pin: { x: 190, y: 110, dir: -1 }, tag: [195, 170] },
  cirrostratus: { box: [300, 50, 200, 140], pin: { x: 352, y: 104, dir: -1 }, tag: [400, 196] },
  cirrus: { box: [512, 52, 170, 92], pin: { x: 588, y: 96, dir: -1 }, tag: [600, 160] },
  altocumulus: { box: [112, 262, 170, 70], pin: { x: 190, y: 294, dir: -1 }, tag: [196, 352] },
  altostratus: { box: [326, 280, 240, 64], pin: { x: 470, y: 312, dir: -1 }, tag: [446, 362] },
  nimbostratus: { box: [86, 392, 132, 164], pin: { x: 150, y: 440, dir: -1 }, tag: [152, 380] },
  stratus: { box: [230, 500, 140, 34], pin: { x: 300, y: 516, dir: 1 }, tag: [300, 494] },
  stratocumulus: { box: [382, 456, 140, 52], pin: { x: 450, y: 480, dir: -1 }, tag: [452, 526] },
  cumulus: { box: [532, 484, 70, 40], pin: { x: 566, y: 506, dir: 1 }, tag: [566, 474] },
  congestus: { box: [606, 352, 92, 180], pin: { x: 650, y: 424, dir: -1 }, tag: [652, 546] },
  cumulonimbus: { box: [676, 130, 200, 426], pin: { x: 782, y: 330, dir: -1 }, tag: [800, 118] },
}

/* ---------- drawing helpers ---------- */

/** A tiny seeded random, so a cloud's wobble is the same on every render. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => Math.round(n * 10) / 10

/**
 * A heap cloud: scalloped lobes over a dome from (cx - w/2, base) to (cx + w/2, base), flat-bottomed. Returns the
 * outline and the short inner "pencil" arcs drawn under some lobes.
 */
export function heap(cx: number, base: number, w: number, h: number, seed: number, lobes = 8) {
  const r = rng(seed)
  const pts: [number, number][] = []
  for (let k = 0; k <= lobes; k++) {
    const t = Math.PI - (Math.PI * k) / lobes
    const lift = k === 0 || k === lobes ? 0 : Math.sin(t) * h * (0.82 + r() * 0.3)
    pts.push([cx + Math.cos(t) * (w / 2) * (k === 0 || k === lobes ? 1 : 0.96 + r() * 0.08), base - lift])
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  const inner: string[] = []
  for (let k = 0; k < lobes; k++) {
    const [x0, y0] = pts[k]
    const [x1, y1] = pts[k + 1]
    const chord = Math.hypot(x1 - x0, y1 - y0)
    const rad = chord * (0.56 + r() * 0.16)
    d += ` A${f(rad)} ${f(rad)} 0 0 1 ${f(x1)} ${f(y1)}`
    if (k % 2 === 1 && k < lobes - 1 && y0 < base - h * 0.25) inner.push(`M${f(x0 + chord * 0.15)} ${f(y0 + 9)} A${f(rad)} ${f(rad)} 0 0 1 ${f(x1 - chord * 0.2)} ${f(y1 + 9)}`)
  }
  // a gently curved base back to the start
  d += ` Q${f(cx)} ${f(base + 3)} ${f(pts[0][0])} ${f(pts[0][1])} Z`
  return { d, inner }
}

/** A sheet of layer cloud: a band with a softly wavy top and bottom. */
export function sheet(x0: number, x1: number, top: number, bot: number, seed: number, waves = 6) {
  const r = rng(seed)
  const step = (x1 - x0) / waves
  let d = `M${f(x0)} ${f((top + bot) / 2)}`
  for (let k = 0; k < waves; k++) d += ` Q${f(x0 + step * (k + 0.5))} ${f(top - 3 + r() * 8)} ${f(x0 + step * (k + 1))} ${f(top + r() * 4)}`
  d += ` Q${f(x1 + 8)} ${f((top + bot) / 2)} ${f(x1)} ${f(bot)}`
  for (let k = waves; k > 0; k--) d += ` Q${f(x0 + step * (k - 0.5))} ${f(bot + 3 - r() * 6)} ${f(x0 + step * (k - 1))} ${f(bot - r() * 3)}`
  d += ` Q${f(x0 - 8)} ${f((top + bot) / 2)} ${f(x0)} ${f((top + bot) / 2)} Z`
  return d
}

/** Gradient and filter ids, unique per drawing so several skies can share a page. */
export function useSkyIds() {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '')
  return { sky: `ca-sky-${u}`, sea: `ca-sea-${u}`, puff: `ca-puff-${u}`, grey: `ca-grey-${u}`, storm: `ca-storm-${u}`, soft: `ca-soft-${u}`, sun: `ca-sun-${u}` }
}
export type SkyIds = ReturnType<typeof useSkyIds>

export function SkyDefs({ ids }: { ids: SkyIds }) {
  return (
    <defs>
      <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5f93c2" />
        <stop offset="0.45" stopColor="#9cc4e2" />
        <stop offset="1" stopColor="#e4eff6" />
      </linearGradient>
      <linearGradient id={ids.sea} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3f6f93" />
        <stop offset="1" stopColor="#0f3a5c" />
      </linearGradient>
      <linearGradient id={ids.puff} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.6" stopColor="#f3f7fa" />
        <stop offset="1" stopColor="#c6d3df" />
      </linearGradient>
      <linearGradient id={ids.grey} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e7ecf1" />
        <stop offset="1" stopColor="#9eacba" />
      </linearGradient>
      <linearGradient id={ids.storm} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4f7fa" />
        <stop offset="0.55" stopColor="#b9c4cf" />
        <stop offset="1" stopColor="#4f5d6e" />
      </linearGradient>
      <radialGradient id={ids.sun}>
        <stop offset="0" stopColor="#fff9e0" />
        <stop offset="0.55" stopColor="#ffe9a3" />
        <stop offset="1" stopColor="#ffe9a3" stopOpacity="0" />
      </radialGradient>
      <filter id={ids.soft} x="-10%" y="-30%" width="120%" height="160%">
        <feGaussianBlur stdDeviation="2.2" />
      </filter>
    </defs>
  )
}

/** One heap with its pencil line and shading arcs. */
function Heap({ cx, base, w, h, seed, lobes, fill, ink = '#6c8096' }: { cx: number; base: number; w: number; h: number; seed: number; lobes?: number; fill: string; ink?: string }) {
  const { d, inner } = heap(cx, base, w, h, seed, lobes)
  return (
    <g>
      <path d={d} fill={fill} stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
      {inner.map((p, i) => (
        <path key={i} d={p} fill="none" stroke={ink} strokeWidth="1.1" strokeLinecap="round" opacity=".45" />
      ))}
    </g>
  )
}

/** Rain under a cloud: steady (even lines) or showery (patchy shafts). */
function Rain({ x0, x1, top, bottom, kind, seed }: { x0: number; x1: number; top: number; bottom: number; kind: 'steady' | 'showery'; seed: number }) {
  const r = rng(seed)
  const lines: string[] = []
  if (kind === 'steady') {
    for (let x = x0; x <= x1; x += 9) lines.push(`M${f(x)} ${f(top + r() * 6)} L${f(x - 10)} ${f(bottom)}`)
  } else {
    for (let x = x0; x <= x1; x += 5) {
      if (r() < 0.35) continue
      const t = top + r() * 10
      lines.push(`M${f(x)} ${f(t)} L${f(x - 4)} ${f(bottom - r() * 30)}`)
    }
  }
  return <path className={`ca-rain ca-rain-${kind}`} d={lines.join(' ')} fill="none" stroke={kind === 'steady' ? '#6e7f90' : '#56677a'} strokeWidth={kind === 'steady' ? 1.3 : 1.6} strokeLinecap="round" opacity={kind === 'steady' ? 0.55 : 0.6} />
}

export function Bolt({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <path className="ca-bolt" transform={`translate(${x} ${y}) scale(${scale})`} d="M0 0 L-9 26 L-1 26 L-12 58 L10 18 L1 18 L9 0 Z" fill="#ffd34d" stroke="#b07a00" strokeWidth="1.2" strokeLinejoin="round" />
}

/* ---------- the eleven clouds, each drawn at its place in the sky ---------- */

function Cirrus() {
  const wisps = [
    'M520 120 C560 112 600 92 640 70 C652 63 662 60 674 62',
    'M530 136 C572 128 610 112 650 94 C660 90 668 90 676 94',
    'M548 100 C580 96 606 84 630 66 C638 60 646 56 656 58',
    'M560 140 C590 136 618 128 644 116',
    'M600 82 C620 76 634 66 646 58',
  ]
  return (
    <g className="ca-wisps">
      {wisps.map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="#ffffff" strokeWidth={5 - (i % 3)} strokeLinecap="round" opacity=".55" />
          <path d={d} fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" opacity=".95" />
          <path d={d} fill="none" stroke="#7d93a8" strokeWidth=".8" strokeLinecap="round" opacity=".45" strokeDasharray="30 10 50 8" />
        </g>
      ))}
    </g>
  )
}

function Cirrostratus({ ids }: { ids: SkyIds }) {
  return (
    <g>
      <ellipse cx="400" cy="120" rx="98" ry="64" fill="#ffffff" opacity=".42" filter={`url(#${ids.soft})`} />
      <circle cx="400" cy="120" r="46" fill="none" stroke="#ffffff" strokeWidth="6" opacity=".7" filter={`url(#${ids.soft})`} />
      <circle cx="400" cy="120" r="46" fill="none" stroke="#f6e7b0" strokeWidth="1.2" opacity=".9" />
      <circle cx="400" cy="120" r="24" fill={`url(#${ids.sun})`} />
      <circle cx="400" cy="120" r="9" fill="#fff6cf" stroke="#e5b93b" strokeWidth="1.2" />
    </g>
  )
}

function Cirrocumulus() {
  const r = rng(7)
  const dots: ReactNode[] = []
  for (let row = 0; row < 5; row++) {
    const y = 88 + row * 13
    const half = 80 - Math.abs(row - 2) * 14
    for (let x = 195 - half; x <= 195 + half; x += 15) {
      const wob = Math.sin((x + row * 20) / 18) * 3
      dots.push(<ellipse key={`${row}-${x}`} cx={f(x + r() * 4)} cy={f(y + wob)} rx={f(5 + r() * 2.5)} ry={f(3.4 + r() * 1.2)} fill="#ffffff" stroke="#8ea3b8" strokeWidth=".7" opacity=".95" />)
    }
  }
  return <g>{dots}</g>
}

function Altocumulus({ ids }: { ids: SkyIds }) {
  const puffs: ReactNode[] = []
  const rows = [
    { y: 284, xs: [130, 166, 202, 238, 268] },
    { y: 304, xs: [146, 182, 220, 254] },
    { y: 324, xs: [126, 162, 198, 234, 266] },
  ]
  rows.forEach((row, i) => row.xs.forEach((x, j) => puffs.push(<Heap key={`${i}-${j}`} cx={x} base={row.y} w={28 + ((i + j) % 3) * 4} h={14 + ((i * 2 + j) % 3) * 3} seed={100 + i * 10 + j} lobes={5} fill={`url(#${ids.grey})`} ink="#7a8da1" />)))
  return <g>{puffs}</g>
}

function Altostratus({ ids }: { ids: SkyIds }) {
  return (
    <g>
      <circle cx="470" cy="312" r="13" fill="#fff4c8" opacity=".85" />
      <path d={sheet(330, 562, 290, 338, 21, 7)} fill="#a7b4c2" opacity=".82" filter={`url(#${ids.soft})`} />
      <path d={sheet(350, 540, 298, 326, 22, 6)} fill="#b8c3ce" opacity=".6" />
      <circle cx="470" cy="312" r="10" fill="#fdf1c4" opacity=".55" />
    </g>
  )
}

function Nimbostratus({ ids }: { ids: SkyIds }) {
  const layers = [
    { t: 396, b: 420, x0: 98, x1: 214, c: '#c3ccd5' },
    { t: 414, b: 440, x0: 92, x1: 210, c: '#aab5c0' },
    { t: 434, b: 462, x0: 88, x1: 206, c: '#8f9cab' },
    { t: 456, b: 486, x0: 90, x1: 202, c: '#728193' },
  ]
  return (
    <g>
      <Rain x0={100} x1={196} top={482} bottom={Y_SEA} kind="steady" seed={31} />
      {layers.map((l, i) => (
        <path key={i} d={sheet(l.x0, l.x1, l.t, l.b, 40 + i, 5)} fill={l.c} stroke="#5d6c7d" strokeWidth=".9" strokeOpacity=".5" />
      ))}
      <path d={sheet(92, 206, 470, 486, 49, 5)} fill="#65748a" opacity=".6" filter={`url(#${ids.soft})`} />
    </g>
  )
}

function Stratus({ ids }: { ids: SkyIds }) {
  return (
    <g>
      <path d={sheet(232, 368, 504, 530, 51, 6)} fill="#b3bec9" filter={`url(#${ids.soft})`} />
      <path d={sheet(240, 360, 508, 526, 52, 6)} fill="#c3ccd5" stroke="#7d8c9b" strokeWidth=".8" strokeOpacity=".5" />
    </g>
  )
}

function Stratocumulus({ ids }: { ids: SkyIds }) {
  const lumps = [
    { cx: 404, w: 48, h: 26 },
    { cx: 438, w: 52, h: 32 },
    { cx: 474, w: 50, h: 28 },
    { cx: 506, w: 34, h: 20 },
  ]
  return (
    <g>
      {lumps.map((l, i) => (
        <Heap key={i} cx={l.cx} base={504} w={l.w} h={l.h} seed={60 + i} lobes={5} fill={`url(#${ids.grey})`} ink="#6f8296" />
      ))}
    </g>
  )
}

function Cumulus({ ids }: { ids: SkyIds }) {
  return <Heap cx={566} base={522} w={64} h={36} seed={81} lobes={7} fill={`url(#${ids.puff})`} />
}

function Congestus({ ids }: { ids: SkyIds }) {
  // drawn top down, so each lower lobe bulges over the one above: a cauliflower, not a stack
  return (
    <g>
      <Rain x0={626} x1={680} top={528} bottom={Y_SEA} kind="showery" seed={91} />
      <Heap cx={652} base={446} w={58} h={78} seed={94} lobes={6} fill={`url(#${ids.puff})`} />
      <Heap cx={646} base={494} w={76} h={80} seed={93} lobes={7} fill={`url(#${ids.puff})`} />
      <Heap cx={630} base={470} w={30} h={26} seed={95} lobes={4} fill={`url(#${ids.puff})`} />
      <Heap cx={654} base={530} w={90} h={66} seed={92} lobes={8} fill={`url(#${ids.grey})`} />
    </g>
  )
}

function Cumulonimbus({ ids }: { ids: SkyIds }) {
  return (
    <g>
      <Rain x0={710} x1={852} top={524} bottom={Y_SEA} kind="showery" seed={101} />
      {/* the anvil, spread downwind by the winds at the top of the weather */}
      <path d="M700 178 C690 166 700 150 724 146 C760 136 820 132 872 138 C878 146 874 156 862 160 C832 166 806 176 790 196 C772 212 742 214 726 202 C714 194 706 188 700 178 Z" fill="#eef2f6" stroke="#6c8096" strokeWidth="1.3" />
      <path d="M712 168 C748 158 806 150 858 148" fill="none" stroke="#9fb1c4" strokeWidth="1.1" opacity=".6" />
      {/* drawn top down, so each lower lobe bulges over the one above */}
      <Heap cx={766} base={304} w={96} h={128} seed={105} lobes={8} fill={`url(#${ids.puff})`} />
      <Heap cx={812} base={330} w={52} h={44} seed={107} lobes={5} fill={`url(#${ids.puff})`} />
      <Heap cx={778} base={394} w={120} h={130} seed={104} lobes={9} fill={`url(#${ids.puff})`} />
      <Heap cx={726} base={420} w={52} h={42} seed={108} lobes={5} fill={`url(#${ids.puff})`} />
      <Heap cx={772} base={474} w={136} h={128} seed={103} lobes={9} fill={`url(#${ids.puff})`} />
      <Heap cx={782} base={530} w={152} h={96} seed={102} lobes={10} fill={`url(#${ids.storm})`} />
      <path d={sheet(712, 852, 512, 532, 106, 6)} fill="#4f5d6e" opacity=".55" filter={`url(#${ids.soft})`} />
      <Bolt x={826} y={496} scale={0.9} />
    </g>
  )
}

const DRAW: Record<CloudId, (p: { ids: SkyIds }) => ReactNode> = {
  cirrus: Cirrus,
  cirrostratus: Cirrostratus,
  cirrocumulus: Cirrocumulus,
  altocumulus: Altocumulus,
  altostratus: Altostratus,
  nimbostratus: Nimbostratus,
  stratus: Stratus,
  stratocumulus: Stratocumulus,
  cumulus: Cumulus,
  congestus: Congestus,
  cumulonimbus: Cumulonimbus,
}

/** The drawn order: high and far first, the big towers last. */
export const DRAW_ORDER: CloudId[] = ['cirrocumulus', 'cirrostratus', 'cirrus', 'altocumulus', 'altostratus', 'nimbostratus', 'stratus', 'stratocumulus', 'cumulus', 'congestus', 'cumulonimbus']

export function CloudArt({ id, ids }: { id: CloudId; ids: SkyIds }) {
  const Draw = DRAW[id]
  return <Draw ids={ids} />
}

function SkyBackground({ ids, x = 0, y = 0, w = SKY_W, h = SKY_H }: { ids: SkyIds; x?: number; y?: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${ids.sky})`} />
      {Y_SEA < y + h && (
        <g>
          <rect x={x} y={Y_SEA} width={w} height={y + h - Y_SEA} fill={`url(#${ids.sea})`} />
          <path d={`M${x} ${Y_SEA + 14} q20 -4 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} fill="none" stroke="#ffffff" strokeWidth="1" opacity=".25" />
          <line x1={x} x2={x + w} y1={Y_SEA} y2={Y_SEA} stroke="#cfe6f3" strokeWidth="1.2" opacity=".7" />
        </g>
      )}
    </g>
  )
}

/** The band lines with their heights, and the band names. */
function Bands() {
  return (
    <g className="ca-bands" aria-hidden="true">
      {[
        { y: Y_HIGH, m: '7000 m', ft: '23,000 ft' },
        { y: Y_LOW, m: '2000 m', ft: '6500 ft' },
      ].map(b => (
        <g key={b.y}>
          <line x1="0" x2={SKY_W} y1={b.y} y2={b.y} stroke="#ffffff" strokeWidth="1.4" strokeDasharray="10 7" opacity=".85" />
          <text x="12" y={b.y - 8} className="ca-height">
            {b.m}
          </text>
          <text x="12" y={b.y + 20} className="ca-height ca-ft">
            {b.ft}
          </text>
        </g>
      ))}
      <text x="12" y="34" className="ca-band">
        HIGH
      </text>
      <text x="12" y={Y_HIGH + 48} className="ca-band">
        MIDDLE
      </text>
      <text x="12" y={Y_LOW + 48} className="ca-band">
        LOW
      </text>
    </g>
  )
}

/** What a screen reader hears for the whole sky. */
export const skyLabel = () => `Cloud chart by height, with lines at about 2000 metres (6500 feet) and 7000 metres (23,000 feet). ${BAND_ORDER.map(b => `${CLOUD_BANDS[b].name}: ${CLOUDS.filter(c => c.band === b).map(c => c.name.toLowerCase()).join(', ')}.`).join(' ')}`

interface SceneProps {
  /** the cloud being looked at; the others fade back */
  selected?: CloudId | null
  /** draw each cloud's name beside it (hidden on narrow screens) */
  names?: boolean
  /** a pointer tap on a cloud; the buttons beside the picture are the keyboard route */
  onPick?: (id: CloudId) => void
  /** drift the clouds gently (off under reduced motion, via CSS) */
  drift?: boolean
  label?: string
  children?: ReactNode
}

/** The whole sky, every cloud in its band. */
export function SkyScene({ selected, names, onPick, drift, label, children }: SceneProps) {
  const ids = useSkyIds()
  return (
    <svg viewBox={`0 0 ${SKY_W} ${SKY_H}`} className={`ca-svg${drift ? ' ca-drift' : ''}${selected ? ' ca-has-sel' : ''}`} role="img" aria-label={label ?? skyLabel()}>
      <SkyDefs ids={ids} />
      <SkyBackground ids={ids} />
      <Bands />
      {DRAW_ORDER.map((id, i) => {
        const [x, y, w, h] = SKY_LAYOUT[id].box
        const on = selected === id
        return (
          <g key={id} className={`ca-cloud ca-${id}${on ? ' is-on' : ''}`} style={{ animationDelay: `${-i * 2.7}s` }} onClick={onPick ? () => onPick(id) : undefined} data-cloud={id} aria-hidden="true">
            {on && <rect className="ca-glow" x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx="18" />}
            {onPick && <rect className="ca-hit" x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="14" />}
            <CloudArt id={id} ids={ids} />
          </g>
        )
      })}
      {names &&
        DRAW_ORDER.map(id => (
          <text key={id} x={SKY_LAYOUT[id].tag[0]} y={SKY_LAYOUT[id].tag[1]} textAnchor="middle" className={`ca-name${selected === id ? ' is-on' : ''}`} aria-hidden="true">
            {CLOUD[id].name}
          </text>
        ))}
      {children}
    </svg>
  )
}

/** A close-up of one cloud, cropped from the sky: the quiz and flashcard picture. */
export function CloudPicture({ id, label }: { id: CloudId; label?: string }) {
  const ids = useSkyIds()
  const [bx, by, bw, bh] = SKY_LAYOUT[id].box
  // pad round the cloud, landscape for most and nearly square for the towers; the sky is drawn to fit the crop
  const h = Math.min(SKY_H, Math.max(bh + 60, 160))
  const w = Math.max(bw + 80, h * (bh > 200 ? 0.9 : 1.4))
  const x = bx + bw / 2 - w / 2
  const y = Math.min(Math.max(0, by + bh / 2 - h / 2), SKY_H - h)
  return (
    <svg viewBox={`${f(x)} ${f(y)} ${f(w)} ${f(h)}`} className="ca-picture" role="img" aria-label={label ?? 'A cloud in the sky. Which cloud is it?'}>
      <SkyDefs ids={ids} />
      <SkyBackground ids={ids} x={x} y={y} w={w} h={h} />
      <CloudArt id={id} ids={ids} />
    </svg>
  )
}
