import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { Dividers, LatBorder, LonBorder } from '../../visuals/ChartPieces'
import { PRACTICE_CHART as F, chartHeight, chartWidth, fmtLat, fmtLon, latToY, lonToX, measureOnLatScale, readOnLonScale, xToLon, yToLat, type Pt } from '../../visuals/chartMath'
import { useTween } from '../../lib/useTween'

const W = chartWidth(F)
const H = chartHeight(F)
const X1 = F.x0 + W
const Y1 = F.y0 + H
const VB_W = X1 + 70
const VB_H = Y1 + 34
const BAND = 16
/** minutes past 45° N and 75° W */
const minLat = (m: number) => 45 + m / 60
const minLon = (m: number) => 75 + m / 60
const pos = (latMin: number, lonMin: number): Pt => ({ x: lonToX(F, minLon(lonMin)), y: latToY(F, minLat(latMin)) })

/** Marks on the practice chart: fictional, placed at real-looking positions. */
const MARKS = {
  lt: { name: 'Île Ronde light', short: 'light', at: pos(25.6, 49.2) },
  g3: { name: 'green buoy “P3”', short: 'P3', at: pos(21.4, 51.8) },
  r6: { name: 'red buoy “S6”', short: 'S6', at: pos(22.3, 43.5) },
  ma: { name: 'fairway buoy “MA”', short: 'MA', at: pos(26.9, 42.4) },
} as const
type MarkId = keyof typeof MARKS
const PAIRS: [MarkId, MarkId][] = [
  ['lt', 'g3'],
  ['g3', 'r6'],
  ['lt', 'ma'],
  ['r6', 'ma'],
]

const FIXES = [
  { lat: 24.0, lon: 46.5, near: 'in open water between the island and the fairway buoy' },
  { lat: 21.4, lon: 51.8, near: 'right on the green buoy P3' },
  { lat: 26.5, lon: 51.0, near: 'just off the north shore: check the soundings, it’s shallow' },
  { lat: 22.8, lon: 47.0, near: 'in the middle of the bay' },
]

const SOUNDINGS: [number, number, string][] = [
  [180, 230, '8'], [300, 260, '12'], [360, 200, '14'], [420, 150, '11'], [480, 240, '16'], [260, 330, '13'], [180, 400, '7'], [340, 400, '15'], [400, 360, '18'], [150, 300, '5'], [120, 150, '3'], [500, 120, '9'], [400, 300, '17'],
]

type Phase = 'chart' | 'lat' | 'lon'

function useSvgPoint(ref: React.RefObject<SVGSVGElement | null>) {
  return (e: { clientX: number; clientY: number }): Pt | null => {
    const svg = ref.current
    const m = svg?.getScreenCTM()
    if (!svg || !m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }
}

const clampChart = (p: Pt): Pt => ({ x: Math.max(F.x0 + 4, Math.min(X1 - 4, p.x)), y: Math.max(F.y0 + 4, Math.min(Y1 - 4, p.y)) })

/** Arrow keys move a point a tenth of a minute (Shift: a whole minute). */
function nudge(p: Pt, e: KeyboardEvent): Pt | null {
  const step = e.shiftKey ? 1 : 0.1
  const lat = yToLat(F, p.y)
  const lon = xToLon(F, p.x)
  const snap = (v: number) => Math.round(v * 600) / 600
  if (e.key === 'ArrowUp') return clampChart({ x: p.x, y: latToY(F, snap(lat + step / 60)) })
  if (e.key === 'ArrowDown') return clampChart({ x: p.x, y: latToY(F, snap(lat - step / 60)) })
  if (e.key === 'ArrowLeft') return clampChart({ x: lonToX(F, snap(lon + step / 60)), y: p.y })
  if (e.key === 'ArrowRight') return clampChart({ x: lonToX(F, snap(lon - step / 60)), y: p.y })
  return null
}

const where = (p: Pt) => `${fmtLat(yToLat(F, p.y))}, ${fmtLon(xToLon(F, p.x))}`

function ChartBase() {
  const yOfLat = (m: number) => latToY(F, minLat(m))
  const xOfLon = (m: number) => lonToX(F, minLon(m))
  return (
    <g>
      <rect x="0" y="0" width={VB_W} height={VB_H} fill="#f7fafb" />
      <rect x={F.x0} y={F.y0} width={W} height={H} fill="#eef5fa" />
      <clipPath id="cm-clip">
        <rect x={F.x0} y={F.y0} width={W} height={H} />
      </clipPath>
      <g clipPath="url(#cm-clip)">
        {/* graticule every 2′ */}
        {[22, 24, 26].map(m => (
          <line key={`gl${m}`} x1={F.x0} x2={X1} y1={yOfLat(m)} y2={yOfLat(m)} stroke="#c9d6df" strokeWidth="0.8" />
        ))}
        {[42, 44, 46, 48, 50, 52].map(m => (
          <line key={`gn${m}`} y1={F.y0} y2={Y1} x1={xOfLon(m)} x2={xOfLon(m)} stroke="#c9d6df" strokeWidth="0.8" />
        ))}
        {/* shallow water band, then land */}
        <g fill="none" stroke="#cfe6f3" strokeWidth="30" strokeLinejoin="round">
          <path d={NORTH_SHORE} />
          <path d={ISLAND} />
          <path d={SW_SHORE} />
        </g>
        <g fill="#f1e3b8" stroke="#a88f55" strokeWidth="1.2">
          <path d={NORTH_SHORE} />
          <path d={ISLAND} />
          <path d={SW_SHORE} />
        </g>
        {SOUNDINGS.map(([x, y, n]) => (
          <text key={`${x}-${y}`} x={x} y={y} fontSize="11" fontStyle="italic" fill="#4a5967" textAnchor="middle" fontFamily="Newsreader, Georgia, serif">
            {n}
          </text>
        ))}
        <text x="300" y="66" fontSize="12" fill="#6a5628" fontFamily="IBM Plex Sans Condensed" letterSpacing="1">
          NORTH SHORE
        </text>
        <text x="258" y="182" fontSize="10" fill="#6a5628" textAnchor="middle" fontFamily="IBM Plex Sans Condensed">
          Île Ronde
        </text>
        {/* compass rose */}
        <g transform={`translate(${X1 - 62} ${Y1 - 58})`} opacity=".85">
          <circle r="40" fill="none" stroke="#b0157a" strokeWidth="1" />
          <circle r="31" fill="none" stroke="#b0157a" strokeWidth=".6" />
          {Array.from({ length: 36 }, (_, i) => (
            <line key={i} x1="0" y1={-40} x2="0" y2={i % 9 === 0 ? -31 : -36} stroke="#b0157a" strokeWidth=".7" transform={`rotate(${i * 10})`} />
          ))}
          <path d="M0 -28 L5 0 L0 28 L-5 0 Z" fill="#b0157a" opacity=".55" />
          <text y="-44" textAnchor="middle" fontSize="10" fill="#b0157a" fontWeight="700" fontFamily="IBM Plex Sans Condensed">
            N
          </text>
        </g>
        {/* marks */}
        <Mark id="lt" />
        <Mark id="g3" />
        <Mark id="r6" />
        <Mark id="ma" />
      </g>
      <LatBorder x={F.x0 - BAND} w={BAND} from={20} to={28} deg={45} yOf={yOfLat} labels="left" fontSize={14} />
      <LatBorder x={X1} w={BAND} from={20} to={28} deg={45} yOf={yOfLat} labels="right" fontSize={14} />
      <LonBorder y={F.y0 - BAND} h={BAND} from={40} to={54} deg={75} xOf={xOfLon} fontSize={14} />
      <text x={F.x0} y={VB_H - 10} fontSize="11" fill="#4a5967" fontFamily="IBM Plex Sans Condensed">
        Practice chart, Mercator projection. Not for navigation.
      </text>
    </g>
  )
}

function Mark({ id }: { id: MarkId }) {
  const { x, y } = MARKS[id].at
  if (id === 'lt')
    return (
      <g>
        <path d={`M${x} ${y} q-5 -14 0 -22 q5 8 0 22`} fill="#b0157a" opacity=".85" transform={`rotate(25 ${x} ${y})`} />
        <circle cx={x} cy={y} r="3.4" fill="#1c2733" />
        <text x={x - 8} y={y - 14} fontSize="10" textAnchor="end" fill="#1c2733" fontFamily="IBM Plex Sans Condensed">
          Fl 6s
        </text>
      </g>
    )
  const fill = id === 'g3' ? '#1f8a4c' : id === 'r6' ? '#d2232a' : '#fff'
  return (
    <g>
      <circle cx={x} cy={y} r="3" fill="none" stroke="#1c2733" strokeWidth="1" />
      {id === 'ma' ? (
        <g>
          <path d={`M${x - 5} ${y - 4} L${x} ${y - 18} L${x + 5} ${y - 4} Z`} fill="#fff" stroke="#1c2733" strokeWidth="1" />
          <line x1={x} y1={y - 17} x2={x} y2={y - 5} stroke="#d2232a" strokeWidth="2.2" />
        </g>
      ) : (
        <path d={id === 'g3' ? `M${x - 5} ${y - 4} h10 v-12 h-10 z` : `M${x - 5} ${y - 4} L${x} ${y - 18} L${x + 5} ${y - 4} Z`} fill={fill} stroke="#1c2733" strokeWidth="1" />
      )}
      <text x={x + 8} y={y - 8} fontSize="14" fontWeight="700" fill="#1c2733" fontFamily="IBM Plex Sans Condensed">
        {MARKS[id].short}
      </text>
    </g>
  )
}

const NORTH_SHORE = `M${F.x0 - 20} ${F.y0 - 20} H${X1 + 20} V64 Q500 70 470 62 Q430 54 404 72 Q366 98 324 84 Q284 70 254 92 Q232 108 202 98 Q164 86 124 102 Q92 116 ${F.x0 - 20} 108 Z`
const ISLAND = (() => {
  const { x, y } = MARKS.lt.at
  return `M${x} ${y} Q${x + 14} ${y - 20} ${x + 46} ${y - 13} Q${x + 80} ${y - 6} ${x + 76} ${y + 18} Q${x + 70} ${y + 40} ${x + 38} ${y + 38} Q${x + 6} ${y + 34} ${x} ${y} Z`
})()
const SW_SHORE = `M${F.x0 - 20} ${Y1 + 20} V252 Q${F.x0 + 22} 262 ${F.x0 + 32} 300 Q${F.x0 + 42} 340 ${F.x0 + 28} 380 Q${F.x0 + 38} 410 ${F.x0 + 64} ${Y1 + 20} Z`

/* ---------------- the widget ---------------- */

export function ChartMeasure() {
  const [mode, setMode] = useState<'distance' | 'position'>('distance')
  return (
    <div className="widget chartmeasure">
      <Segmented
        label="What to practise"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'distance', label: 'Measure a distance' },
          { value: 'position', label: 'Plot a position' },
        ]}
      />
      {mode === 'distance' ? <DistanceTool /> : <PositionTool />}
    </div>
  )
}

function DistanceTool() {
  const reduce = useReducedMotion() ?? false
  const ref = useRef<SVGSVGElement>(null)
  const toSvg = useSvgPoint(ref)
  const [pair, setPair] = useState<[MarkId, MarkId] | null>(PAIRS[0])
  const [a, setA] = useState<Pt>(MARKS.lt.at)
  const [b, setB] = useState<Pt>(MARKS.g3.at)
  const [phase, setPhase] = useState<Phase>('chart')
  const [drag, setDrag] = useState<'a' | 'b' | null>(null)

  const spread = Math.hypot(b.x - a.x, b.y - a.y)
  const m = measureOnLatScale(F, a, b)
  const lonRead = readOnLonScale(F, a, b)
  const target =
    phase === 'chart'
      ? [(a.x + b.x) / 2, (a.y + b.y) / 2, (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, spread]
      : phase === 'lat'
        ? [F.x0 - BAND * 0.35, (m.top + m.bottom) / 2, 90, spread]
        : [Math.max(F.x0 + spread / 2, Math.min(X1 - spread / 2, (a.x + b.x) / 2)), F.y0 - BAND * 0.35, 0, spread]
  const [cx, cy, ang, sp] = useTween(target, { instant: drag !== null, reduce, wrap: [2] })

  const setTip = (which: 'a' | 'b', p: Pt) => {
    setPair(null)
    setPhase('chart')
    if (which === 'a') setA(p)
    else setB(p)
  }
  const onMove = (e: PointerEvent) => {
    if (!drag) return
    const p = toSvg(e)
    if (p) setTip(drag, clampChart(p))
  }
  const pickPair = (p: [MarkId, MarkId]) => {
    setPair(p)
    setPhase('chart')
    setA(MARKS[p[0]].at)
    setB(MARKS[p[1]].at)
  }
  // read the scale the way a student would: each end to a tenth of a minute, then subtract
  const tenth = (y: number) => Math.round(yToLat(F, y) * 600) / 600
  const nm = Math.round((tenth(m.top) - tenth(m.bottom)) * 600) / 10
  const pairName = pair ? `${MARKS[pair[0]].name} to the ${MARKS[pair[1]].name}` : 'your two points'

  return (
    <>
      <p className="widget-sub">Set the divider points on two marks (drag them, or pick a pair), then lay the dividers on the latitude scale to read the distance.</p>
      <div className="chips" role="group" aria-label="Measure between">
        {PAIRS.map(p => (
          <button key={p.join('-')} className={`chip${pair?.join() === p.join() ? ' on' : ''}`} aria-pressed={pair?.join() === p.join()} onClick={() => pickPair(p)}>
            {MARKS[p[0]].short} → {MARKS[p[1]].short}
          </button>
        ))}
      </div>
      <svg ref={ref} viewBox={`0 0 ${VB_W} ${VB_H}`} className="cm-svg" role="group" aria-label="Practice chart with a latitude scale on both sides and a longitude scale along the top" onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        <ChartBase />
        {phase === 'lat' && <rect x={F.x0 - BAND} y={m.top} width={BAND} height={m.bottom - m.top} fill="#1f8a4c" opacity=".35" />}
        {phase === 'lon' && <rect x={target[0] - spread / 2} y={F.y0 - BAND} width={spread} height={BAND} fill="#d2232a" opacity=".3" />}
        {phase === 'chart' && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b0157a" strokeWidth="1.2" strokeDasharray="4 4" />}
        <Dividers cx={cx} cy={cy} angle={ang} spread={sp} flip={phase === 'lon'} tone={phase === 'lat' ? 'ok' : phase === 'lon' ? 'bad' : 'steel'} />
        {phase === 'chart' &&
          (['a', 'b'] as const).map(k => {
            const p = k === 'a' ? a : b
            return (
              <g
                key={k}
                className="cm-handle"
                role="button"
                tabIndex={0}
                aria-roledescription="draggable point"
                aria-label={`Divider point ${k.toUpperCase()} at ${where(p)}. Arrow keys move it a tenth of a minute; Shift and an arrow, a whole minute.`}
                onPointerDown={e => {
                  e.preventDefault()
                  ;(e.currentTarget.ownerSVGElement ?? e.currentTarget).setPointerCapture?.(e.pointerId)
                  setDrag(k)
                }}
                onKeyDown={e => {
                  const n = nudge(p, e)
                  if (n) {
                    e.preventDefault()
                    setTip(k, n)
                  }
                }}
              >
                <circle cx={p.x} cy={p.y} r="28" fill="transparent" />
                <circle cx={p.x} cy={p.y} r="9" fill="none" stroke="#b0157a" strokeWidth="2" className="cm-ring" />
                <text x={p.x} y={p.y + 24} textAnchor="middle" fontSize="11" fontWeight="700" fill="#b0157a" fontFamily="IBM Plex Sans Condensed">
                  {k.toUpperCase()}
                </text>
              </g>
            )
          })}
      </svg>
      <div className="cm-actions">
        <button className="btn" onClick={() => setPhase('lat')} aria-pressed={phase === 'lat'}>
          Lay on the latitude scale
        </button>
        <button className="btn-ghost" onClick={() => setPhase('lon')} aria-pressed={phase === 'lon'}>
          Try the longitude scale
        </button>
        {phase !== 'chart' && (
          <button className="btn-text" onClick={() => setPhase('chart')}>
            Back to the chart
          </button>
        )}
      </div>
      <div className={`cm-readout ${phase}`} aria-live="polite">
        {phase === 'chart' && (
          <p>
            Dividers set from {pairName}. Now carry them, without changing the spread, to the latitude scale <em>level with</em> the two points (or as near as the printed scale allows).
          </p>
        )}
        {phase === 'lat' && (
          <p>
            They span {fmtLat(yToLat(F, m.bottom))} to {fmtLat(yToLat(F, m.top))}: <strong>{nm.toFixed(1)}′ of latitude = {nm.toFixed(1)} nautical miles</strong>. One minute of latitude is one nautical mile.
          </p>
        )}
        {phase === 'lon' && (
          <p>
            On the longitude scale they span {lonRead.toFixed(1)}′, but that is <strong>not {lonRead.toFixed(1)} nm</strong>. Here a minute of longitude is only {(m.nm / lonRead).toFixed(2)} nm, so you would be {Math.round((lonRead / m.nm - 1) * 100)}% out. The real distance is {nm.toFixed(1)} nm. Never measure on the longitude scale.
          </p>
        )}
      </div>
    </>
  )
}

function PositionTool() {
  const reduce = useReducedMotion() ?? false
  const ref = useRef<SVGSVGElement>(null)
  const toSvg = useSvgPoint(ref)
  const [p, setP] = useState<Pt>(pos(24, 48))
  const [fix, setFix] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [shown, setShown] = useState(false)
  const f = FIXES[fix]
  const target = pos(f.lat, f.lon)
  const [px, py] = useTween([p.x, p.y], { instant: dragging || !shown, reduce })
  const lat = yToLat(F, py)
  const lon = xToLon(F, px)
  const tenths = (v: number) => Math.round((v - Math.floor(v)) * 600)
  const hit = tenths(yToLat(F, p.y)) === Math.round(f.lat * 10) && tenths(xToLon(F, p.x)) === Math.round(f.lon * 10)
  const move = (n: Pt) => {
    setShown(false)
    setP(n)
  }
  const fixText = `${fmtLat(minLat(f.lat))}, ${fmtLon(minLon(f.lon))}`
  return (
    <>
      <p className="widget-sub">
        Your GNSS reads <strong className="cm-fix">{fixText}</strong>. Move the cross to that position: latitude from the side scale, longitude from the top.
      </p>
      <svg
        ref={ref}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="cm-svg"
        role="group"
        aria-label="Practice chart with a movable position cross"
        onPointerDown={e => {
          const q = toSvg(e)
          if (!q) return
          ;(e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId)
          setDragging(true)
          move(clampChart(q))
        }}
        onPointerMove={e => {
          if (!dragging) return
          const q = toSvg(e)
          if (q) move(clampChart(q))
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <ChartBase />
        <line x1={F.x0 - BAND} x2={px} y1={py} y2={py} stroke="#b0157a" strokeWidth="1.4" strokeDasharray="5 4" />
        <line x1={px} x2={px} y1={F.y0 - BAND} y2={py} stroke="#b0157a" strokeWidth="1.4" strokeDasharray="5 4" />
        <rect x={F.x0 - BAND - 2} y={py - 1.5} width={BAND + 4} height="3" fill="#b0157a" />
        <rect x={px - 1.5} y={F.y0 - BAND - 2} width="3" height={BAND + 4} fill="#b0157a" />
        <g
          className="cm-handle"
          role="button"
          tabIndex={0}
          aria-roledescription="draggable point"
          aria-label={`Position cross at ${fmtLat(lat)}, ${fmtLon(lon)}. Arrow keys move it a tenth of a minute; Shift and an arrow, a whole minute.`}
          onKeyDown={e => {
            const n = nudge(p, e)
            if (n) {
              e.preventDefault()
              move(n)
            }
          }}
        >
          <circle cx={px} cy={py} r="28" fill="transparent" />
          <circle cx={px} cy={py} r="10" fill="none" stroke={hit ? '#1f8a4c' : '#b0157a'} strokeWidth="2.2" />
          <path d={`M${px - 16} ${py} H${px + 16} M${px} ${py - 16} V${py + 16}`} stroke={hit ? '#1f8a4c' : '#b0157a'} strokeWidth="1.6" />
        </g>
      </svg>
      <div className="cm-actions">
        <button
          className="btn-ghost"
          onClick={() => {
            setShown(true)
            setP(target)
          }}
        >
          Show me
        </button>
        <button
          className="btn"
          onClick={() => {
            setShown(false)
            setFix(i => (i + 1) % FIXES.length)
          }}
        >
          Next fix
        </button>
      </div>
      <div className={`cm-readout ${hit ? 'lat' : 'chart'}`} aria-live="polite">
        <p>
          Cross at <strong>{fmtLat(lat)}, {fmtLon(lon)}</strong>.{' '}
          {hit ? (
            <span className="ok-text">That’s the fix: you are {f.near}.</span>
          ) : (
            <span>
              {Math.abs(yToLat(F, p.y) - minLat(f.lat)) * 60 >= 0.05 ? (yToLat(F, p.y) > minLat(f.lat) ? 'Go south (down) a little. ' : 'Go north (up) a little. ') : 'Latitude is right. '}
              {Math.abs(xToLon(F, p.x) - minLon(f.lon)) * 60 >= 0.05 ? (xToLon(F, p.x) > minLon(f.lon) ? 'West longitude gets smaller to the east: move right.' : 'Move left (west) a little.') : 'Longitude is right.'}
            </span>
          )}
        </p>
      </div>
    </>
  )
}

export default ChartMeasure
