/** Drawing pieces shared by the chart-measuring explainer and its quiz picture: chart border scales and dividers. */

const INK = '#1c2733'

/**
 * A chart's latitude border: alternating black and white minute bands with tenth-of-a-minute ticks.
 * `yOf(minute)` gives the pixel for a minute past `deg`°; minutes run from `from` to `to` (south to north).
 */
export function LatBorder({ x, w, from, to, deg, yOf, labels = 'left', fontSize = 12 }: { x: number; w: number; from: number; to: number; deg: number; yOf: (m: number) => number; labels?: 'left' | 'right' | 'none'; fontSize?: number }) {
  const bands = []
  const ticks = []
  const text = []
  for (let m = from; m < to; m++) {
    const y1 = yOf(m + 1)
    const y0 = yOf(m)
    bands.push(<rect key={`b${m}`} x={x} y={y1} width={w} height={y0 - y1} fill={m % 2 ? INK : '#fff'} />)
    for (let t = 1; t < 10; t++) {
      const y = yOf(m + t / 10)
      const len = t === 5 ? w * 0.62 : w * 0.36
      ticks.push(<line key={`t${m}-${t}`} x1={labels === 'right' ? x : x + w - len} x2={labels === 'right' ? x + len : x + w} y1={y} y2={y} stroke={m % 2 ? '#fff' : INK} strokeWidth="0.8" />)
    }
  }
  if (labels !== 'none')
    for (let m = from; m <= to; m++) {
      const lx = labels === 'left' ? x - 4 : x + w + 4
      text.push(
        <text key={`l${m}`} x={lx} y={yOf(m) + fontSize * 0.35} textAnchor={labels === 'left' ? 'end' : 'start'} fontSize={fontSize} fill={INK} fontFamily="IBM Plex Sans Condensed">
          {m % 60 === 0 || m === from ? `${deg + Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}′` : `${m % 60}′`}
        </text>,
      )
    }
  return (
    <g aria-hidden>
      {bands}
      {ticks}
      <rect x={x} y={yOf(to)} width={w} height={yOf(from) - yOf(to)} fill="none" stroke={INK} strokeWidth="1" />
      {text}
    </g>
  )
}

/** The longitude border along the top: minutes WEST, so they increase to the left. */
export function LonBorder({ y, h, from, to, deg, xOf, fontSize = 12 }: { y: number; h: number; from: number; to: number; deg: number; xOf: (m: number) => number; fontSize?: number }) {
  const bands = []
  const ticks = []
  const text = []
  for (let m = from; m < to; m++) {
    const x0 = xOf(m + 1)
    const x1 = xOf(m)
    bands.push(<rect key={`b${m}`} x={x0} y={y} width={x1 - x0} height={h} fill={m % 2 ? INK : '#fff'} />)
    for (let t = 1; t < 10; t++) {
      const x = xOf(m + t / 10)
      const len = t === 5 ? h * 0.62 : h * 0.36
      ticks.push(<line key={`t${m}-${t}`} x1={x} x2={x} y1={y + h - len} y2={y + h} stroke={m % 2 ? '#fff' : INK} strokeWidth="0.8" />)
    }
  }
  for (let m = from; m <= to; m += 2)
    text.push(
      <text key={`l${m}`} x={xOf(m)} y={y - 4} textAnchor="middle" fontSize={fontSize} fill={INK} fontFamily="IBM Plex Sans Condensed">
        {m === to ? `0${deg}°${m}′W` : `${m}′`}
      </text>,
    )
  return (
    <g aria-hidden>
      {bands}
      {ticks}
      <rect x={xOf(to)} y={y} width={xOf(from) - xOf(to)} height={h} fill="none" stroke={INK} strokeWidth="1" />
      {text}
    </g>
  )
}

/**
 * A pair of dividers seen from above, drawn with their two points at (cx ± spread/2) along `angle` (degrees,
 * 0 = pointing east). The hinge sits on the side given by `flip`.
 */
export function Dividers({ cx, cy, angle, spread, flip = false, tone = 'steel', leg: L = 150 }: { cx: number; cy: number; angle: number; spread: number; flip?: boolean; tone?: 'steel' | 'ok' | 'bad'; leg?: number }) {
  const half = Math.min(spread / 2, L - 2)
  const hinge = Math.sqrt(L * L - half * half) * (flip ? 1 : -1)
  const tip = tone === 'ok' ? '#1f8a4c' : tone === 'bad' ? '#d2232a' : '#b0157a'
  const leg = (sx: number) => {
    // a tapered leg from the hinge (0, hinge) to the point (sx, 0)
    const dx = sx
    const dy = -hinge
    const len = Math.hypot(dx, dy)
    const nx = (-dy / len) * 4
    const ny = (dx / len) * 4
    return `M${nx} ${hinge + ny} L${sx} 0 L${-nx} ${hinge - ny} Z`
  }
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${angle})`} aria-hidden>
      <path d={leg(-half)} fill="#8a97a3" stroke="#3a4754" strokeWidth="1" strokeLinejoin="round" opacity=".92" />
      <path d={leg(half)} fill="#a9b4be" stroke="#3a4754" strokeWidth="1" strokeLinejoin="round" opacity=".92" />
      <circle cx="0" cy={hinge} r="8" fill="#0f3a5c" stroke="#fff" strokeWidth="1.5" />
      <circle cx="0" cy={hinge} r="2.5" fill="#fff" />
      <circle cx={-half} cy="0" r="3.2" fill={tip} stroke="#fff" strokeWidth="1" />
      <circle cx={half} cy="0" r="3.2" fill={tip} stroke="#fff" strokeWidth="1" />
    </g>
  )
}

/**
 * Quiz picture: dividers laid on a stretch of a chart's latitude scale (45°21′ to 45°26′ N), their points at
 * minutes `from` and `to` past 45°.
 */
export function LatScaleReading({ from, to, size = 340 }: { from: number; to: number; size?: number }) {
  const lo = 21
  const hi = 26
  const pxPerMin = 54
  const top = 24
  const yOf = (m: number) => top + (hi - m) * pxPerMin
  const x = 112
  const w = 30
  const mid = (yOf(from) + yOf(to)) / 2
  const spread = Math.abs(yOf(from) - yOf(to))
  return (
    <svg viewBox="0 0 260 320" width={size * 0.81} height={size} className="latscale-q" role="img" aria-label={`Dividers laid on a chart’s latitude scale between 45°${from.toFixed(1)}′N and 45°${to.toFixed(1)}′N`}>
      <rect width="260" height="320" fill="#f7fafb" />
      <rect x={x + w} y="0" width={260 - x - w} height="320" fill="#eef5fa" />
      <LatBorder x={x} w={w} from={lo} to={hi} deg={45} yOf={yOf} fontSize={13} />
      <Dividers cx={x + w * 0.7} cy={mid} angle={90} spread={spread} leg={spread / 2 + 40} />
      <text x="252" y="312" textAnchor="end" fontSize="11" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
        Chart edge: latitude scale
      </text>
    </svg>
  )
}

/**
 * A chart's compass rose (the deck's Part A slide 9): the outer ring in degrees true, the inner ring in degrees
 * magnetic, turned by the local variation (`variation` degrees, west negative), which is printed in the middle.
 */
/** `neutral` leaves the rings unnamed in the accessible label, for questions that ask which ring is which. */
export function CompassRose({ variation = -13, size = 300, neutral = false }: { variation?: number; size?: number; neutral?: boolean }) {
  const R1 = 120 // outer ring (true)
  const R2 = 86 // inner ring (magnetic)
  const pt = (deg: number, r: number) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r]
  const ring = (r: number, rot: number, label: (d: number) => string, fs: number, tag: string) => {
    const els = []
    for (let d = 0; d < 360; d += 5) {
      const len = d % 30 === 0 ? 10 : d % 10 === 0 ? 7 : 4
      const [x1, y1] = pt(d + rot, r)
      const [x2, y2] = pt(d + rot, r - len)
      els.push(<line key={`${tag}${d}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={MAG_ROSE} strokeWidth={d % 30 === 0 ? 1.4 : 0.8} />)
      if (d % 30 === 0) {
        const [tx, ty] = pt(d + rot, r - len - fs * 0.85)
        els.push(
          <text key={`${tag}t${d}`} x={tx} y={ty + fs * 0.35} textAnchor="middle" fontSize={fs} fill={MAG_ROSE} fontFamily="IBM Plex Sans Condensed" transform={`rotate(${d + rot} ${tx} ${ty})`}>
            {label(d)}
          </text>,
        )
      }
    }
    return els
  }
  const v = Math.abs(variation)
  const dir = variation < 0 ? 'W' : 'E'
  const [nx, ny] = pt(variation, R2 - 26)
  return (
    <svg viewBox="-140 -140 280 280" width={size} height={size} className="compass-rose" role="img" aria-label={neutral ? `A chart compass rose: two rings of degrees, the inner one turned ${v}° from the outer, with a note in the middle reading VAR ${v}°${dir}` : `A chart compass rose. The outer ring is marked in degrees true; the inner ring, in degrees magnetic, is turned ${v}° ${dir === 'W' ? 'west' : 'east'}, the local variation printed in the middle.`}>
      <circle r={R1} fill="#fbf3f8" stroke={MAG_ROSE} strokeWidth="1.6" />
      <circle r={R2} fill="#fff" stroke={MAG_ROSE} strokeWidth="1.2" />
      {ring(R1, 0, d => String(d).padStart(3, '0'), 10, 'o')}
      {ring(R2, variation, d => String(d), 8, 'i')}
      {/* true north star on the outer ring, magnetic north arrow on the inner */}
      <path d={`M0 ${-R1 - 4} l-5 -10 h10 Z`} fill={MAG_ROSE} />
      <line x1="0" y1="0" x2={nx} y2={ny} stroke={MAG_ROSE} strokeWidth="1.6" />
      <path d="M0 -9 l-4 9 h8 Z" fill={MAG_ROSE} transform={`translate(${nx} ${ny}) rotate(${variation})`} />
      <line x1="0" y1="0" x2="0" y2={-R2 + 14} stroke={MAG_ROSE} strokeWidth="0.8" strokeDasharray="3 3" />
      <text y="14" textAnchor="middle" fontSize="11" fill={MAG_ROSE} fontFamily="IBM Plex Sans Condensed" fontWeight="600">
        VAR {v}°{dir}
      </text>
    </svg>
  )
}
const MAG_ROSE = '#9a1069'
