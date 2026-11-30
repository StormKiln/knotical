import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Hotspots } from '../../visuals/Hotspots'
import { CompassRose, LatBorder, LonBorder } from '../../visuals/ChartPieces'
import {
  EXCERPT_IDS,
  EXCERPT_PARTS,
  excerptPart,
  stepPart,
} from '../../visuals/chartExcerpt'
import '../../chartExcerpt.css'

const X0 = 66
const X1 = 420
const Y0 = 44
const Y1 = 360
const yOf = (m: number) => Y1 - (m - 20) * ((Y1 - Y0) / 4)
const xOf = (m: number) => X1 - (m - 44) * ((X1 - X0) / 4)

const SHORE = `M${X0} ${Y0} H${X1} V72 Q384 94 336 82 Q288 68 238 92 Q182 112 130 98 Q96 90 ${X0} 100 Z`
const ISLAND =
  'M96 262 Q112 236 150 240 Q190 246 196 280 Q196 312 160 318 Q116 322 100 296 Q94 280 96 262 Z'
const DRYING =
  'M262 98 Q280 112 304 108 Q326 106 336 90 Q310 92 290 84 Q272 86 262 98 Z'

/** A sounding: whole metres with the decimetres as a small figure beside it, as on a metric chart ('' for none). */
const SOUNDINGS: [number, number, string, string][] = [
  [150, 150, '8', '2'],
  [214, 214, '12', '5'],
  [318, 182, '14', ''],
  [262, 170, '9', '3'],
  [370, 226, '16', '4'],
  [230, 300, '7', '1'],
  [250, 344, '13', '6'],
  [122, 200, '4', '1'],
  [396, 150, '11', '8'],
]

function Sounding({
  x,
  y,
  m,
  d,
}: {
  x: number
  y: number
  m: string
  d: string
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize="14"
      fontStyle="italic"
      fill="#4a5967"
      textAnchor="middle"
      fontFamily="Newsreader, Georgia, serif"
    >
      {m}
      {d && (
        <tspan dy="4" fontSize="10">
          {d}
        </tspan>
      )}
    </text>
  )
}

function Block({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="4"
      fill="#fff"
      stroke="#1c2733"
      strokeWidth="1.2"
    />
  )
}

function ExcerptSvg({
  active,
  onPick,
}: {
  active: string | null
  onPick: (id: string) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  return (
    <svg
      ref={svg}
      viewBox="0 0 600 420"
      className="chart-excerpt-svg"
      role="group"
      aria-label="A fictional chart excerpt with eight tappable spots: title block, scale, chart datum, soundings, colours, latitude scale, compass rose and edition date. The list below the chart names each one."
    >
      <rect width="600" height="420" fill="#f7fafb" />
      <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} fill="#fff" />
      <clipPath id="ce-clip">
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} />
      </clipPath>
      <g clipPath="url(#ce-clip)" aria-hidden="true">
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} fill="#fff" />
        <g fill="none" stroke="#cfe6f3" strokeWidth="34" strokeLinejoin="round">
          <path d={SHORE} />
          <path d={ISLAND} />
        </g>
        <g fill="#ebd9a6" stroke="#a88f55" strokeWidth="1.2">
          <path d={SHORE} />
          <path d={ISLAND} />
        </g>
        <path d={DRYING} fill="#b9d3a0" stroke="#6f8f55" strokeWidth="1" />
        {SOUNDINGS.map(([x, y, m, d]) => (
          <Sounding key={`${x}-${y}`} x={x} y={y} m={m} d={d} />
        ))}
        <text
          x="226"
          y="70"
          fontSize="12"
          fill="#6a5628"
          fontFamily="IBM Plex Sans Condensed"
          letterSpacing="1"
        >
          NORTH SHORE
        </text>
        <g transform="translate(290 240)">
          <CompassRose variation={-13} size={120} />
        </g>
      </g>
      <LatBorder
        x={X0 - 16}
        w={16}
        from={20}
        to={24}
        deg={45}
        yOf={yOf}
        labels="left"
        fontSize={12}
      />
      <LatBorder
        x={X1}
        w={16}
        from={20}
        to={24}
        deg={45}
        yOf={yOf}
        labels="none"
      />
      <LonBorder
        y={Y0 - 16}
        h={16}
        from={44}
        to={48}
        deg={75}
        xOf={xOf}
        fontSize={12}
      />
      <text
        x={X0 + (X1 - X0) / 2}
        y="384"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fill="#b0157a"
        fontFamily="IBM Plex Sans Condensed"
        letterSpacing="2"
        aria-hidden="true"
      >
        METRIC
      </text>

      <g aria-hidden="true" fontFamily="IBM Plex Sans Condensed" fill="#1c2733">
        <Block x={438} y={44} w={156} h={176} />
        <text
          x="466"
          y="66"
          fontSize="16"
          fontWeight="700"
          textLength="84"
          lengthAdjust="spacingAndGlyphs"
        >
          ÎLE RONDE
        </text>
        <text
          x="466"
          y="85"
          fontSize="13"
          textLength="116"
          lengthAdjust="spacingAndGlyphs"
        >
          No. 0000 · Fictional
        </text>
        <text
          x="466"
          y="125"
          fontSize="22"
          fontWeight="700"
          textLength="84"
          lengthAdjust="spacingAndGlyphs"
        >
          1:40 000
        </text>
        <text
          x="466"
          y="170"
          fontSize="13"
          textLength="92"
          lengthAdjust="spacingAndGlyphs"
        >
          Depths in metres
        </text>
        <text
          x="466"
          y="187"
          fontSize="13"
          textLength="100"
          lengthAdjust="spacingAndGlyphs"
        >
          below chart datum
        </text>
        <text
          x="466"
          y="208"
          fontSize="12"
          fill="#4a5967"
          textLength="96"
          lengthAdjust="spacingAndGlyphs"
        >
          Mercator projection
        </text>
        <Block x={438} y={290} w={156} h={58} />
        <text
          x="466"
          y="314"
          fontSize="13"
          fontWeight="700"
          textLength="56"
          lengthAdjust="spacingAndGlyphs"
        >
          EDITION
        </text>
        <text
          x="466"
          y="333"
          fontSize="13"
          textLength="84"
          lengthAdjust="spacingAndGlyphs"
        >
          November 2026
        </text>
        <text x="66" y="408" fontSize="11" fill="#4a5967">
          Fictional chart excerpt. Not for navigation.
        </text>
      </g>

      <Hotspots
        parts={EXCERPT_PARTS}
        svg={svg}
        active={active}
        onPick={onPick}
      />
    </svg>
  )
}

export function ChartExcerpt() {
  const [active, setActive] = useState<string | null>(null)
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set())
  const reduced = useReducedMotion()
  const part = active ? excerptPart(active) : undefined
  const pick = (id: string) => {
    setActive(id)
    setSeen((s) => new Set(s).add(id))
  }
  return (
    <div className="widget chart-excerpt">
      <p className="chart-excerpt-lead">
        Tap a dot on the chart to see what that part tells you.
      </p>
      <ExcerptSvg active={active} onPick={pick} />
      <ul className="ce-list" aria-label="Parts of the chart">
        {EXCERPT_PARTS.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={`ce-chip${active === p.id ? ' on' : ''}${seen.has(p.id) ? ' seen' : ''}`}
              aria-pressed={active === p.id}
              onClick={() => pick(p.id)}
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
      <div className="ce-panel" aria-live="polite" aria-atomic="true">
        <motion.div
          key={part?.id ?? 'none'}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        >
          {part ? (
            <>
              <p className="ce-name">{part.name}</p>
              <p className="ce-def">{part.def}</p>
            </>
          ) : (
            <p className="ce-def ce-hint">
              Nothing picked yet. This chart is made up, but it has the parts
              you will find on a real one.
            </p>
          )}
        </motion.div>
      </div>
      <div className="ce-foot">
        <button
          type="button"
          className="btn-text"
          onClick={() => pick(stepPart(active, -1))}
        >
          Previous
        </button>
        <span className="ce-count">
          Seen {seen.size} of {EXCERPT_IDS.length}
        </span>
        <button
          type="button"
          className="btn-text"
          onClick={() => pick(stepPart(active, 1))}
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default ChartExcerpt
