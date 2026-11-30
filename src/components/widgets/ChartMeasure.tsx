import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useGesture } from '@use-gesture/react'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { Dividers, LatBorder, LonBorder } from '../../visuals/ChartPieces'
import { PRACTICE_CHART as F, chartHeight, chartWidth, fmtLat, fmtLon, latMinutePx, latToY, lonToX, measureOnLatScale, readOnLonScale, xToLon, yToLat, type Pt } from '../../visuals/chartMath'
import { HOME_VIEW, RULE_GAP, RULE_LEN, RULE_W, Z_MAX, Z_MIN, bearingTrue, clampSpan, edgeThrough, fmtBearing, keepInView, layDividers, panBy, rulesOnLine, rulesToPoint, slideWithin, snapRules, viewTransform, walkRules, zoomAbout, type Lay, type Rules, type Scales, type View } from '../../visuals/chartTools'
import { useTween } from '../../lib/useTween'
import '../../chartMeasure.css'
import { ariaDisabled } from '../../lib/ariaDisabled'

const W = chartWidth(F)
const H = chartHeight(F)
const X1 = F.x0 + W
const Y1 = F.y0 + H
const VB_W = X1 + 70
const VB_H = Y1 + 34
const BAND = 16
/** the practice chart's compass rose: centre and outer (true) ring radius */
const ROSE: Pt = { x: X1 - 62, y: Y1 - 58 }
const ROSE_R = 40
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
  { lat: 24.0, lon: 46.5, near: 'in open water south-east of the island' },
  { lat: 21.4, lon: 51.8, near: 'right on the green buoy P3' },
  { lat: 26.5, lon: 51.0, near: 'just off the north shore: check the soundings, it’s shallow' },
  { lat: 22.8, lon: 47.0, near: 'in the middle of the bay' },
]

const SOUNDINGS: [number, number, string][] = [
  [180, 230, '8'], [300, 260, '12'], [360, 200, '14'], [420, 150, '11'], [480, 240, '16'], [260, 330, '13'], [180, 400, '7'], [340, 400, '15'], [400, 360, '18'], [150, 300, '5'], [120, 150, '3'], [500, 120, '9'], [400, 300, '17'],
]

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
        <g transform={`translate(${ROSE.x} ${ROSE.y})`} opacity=".85">
          <circle r={ROSE_R} fill="none" stroke="#b0157a" strokeWidth="1" />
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

/* ---------------- zoom, pan and drags ---------------- */

const SCALES: Scales = { latLeftX: F.x0 - BAND * 0.35, latRightX: X1 + BAND * 0.35, lonY: F.y0 - BAND * 0.35, top: F.y0, bottom: Y1, left: F.x0, right: X1 }
/** The dividers' legs are 150 long, so their points open no wider than this. */
const LEG = 150
const MAX_SPREAD = 2 * (LEG - 2)

interface Drag {
  /** the `data-drag` of the thing grabbed, or null for the chart itself */
  kind: string | null
  /** pointer now, and where the drag started, in chart units */
  at: Pt
  from: Pt
  first: boolean
  last: boolean
}

/**
 * The chart's view and its gestures (@use-gesture): pinch, or Ctrl and the wheel (a trackpad pinch), zooms;
 * a mouse drag on the chart pans it once zoomed in; a drag on anything marked `data-drag` goes to `onDrag`.
 * On a phone one finger still scrolls the page (`touch-action: pan-y`), and two fingers pinch and pan.
 */
function useChartView(onDrag: (d: Drag) => void, onTap?: (at: Pt) => void) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [view, setViewState] = useState<View>(HOME_VIEW)
  const viewRef = useRef(view)
  const setView = (v: View) => {
    viewRef.current = v
    setViewState(v)
  }
  /** a screen point in the drawing's frame (viewBox units), ignoring the zoom */
  const toFrame = (x: number, y: number): Pt | null => {
    const m = svgRef.current?.getScreenCTM?.()
    if (!m) return null
    const p = new DOMPoint(x, y).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }
  /** a screen point on the chart itself, allowing for the zoom */
  const toChart = (x: number, y: number): Pt | null => {
    const f = toFrame(x, y)
    const v = viewRef.current
    return f && { x: (f.x - v.tx) / v.z, y: (f.y - v.ty) / v.z }
  }

  // Browsers ignore touch-action on SVG shapes: stop a touch that starts on a handle from scrolling the page.
  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const hold = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('[data-drag]')) e.preventDefault()
    }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])

  interface DragMemo {
    kind: string | null
    pan: boolean
    from: Pt
    frame0: Pt
    v0: View
  }
  useGesture(
    {
      onDrag: ({ first, last, xy: [x, y], initial: [ix, iy], event, memo, pinching, cancel, tap }) => {
        if (pinching) {
          cancel()
          return memo
        }
        let m = memo as DragMemo | undefined
        if (first || !m) {
          const kind = event.target instanceof Element ? (event.target.closest('[data-drag]')?.getAttribute('data-drag') ?? null) : null
          const touch = 'pointerType' in event && event.pointerType === 'touch'
          const from = toChart(ix, iy)
          const frame0 = toFrame(ix, iy)
          if (!from || !frame0) return memo
          m = { kind, pan: kind === null && !touch && viewRef.current.z > 1, from, frame0, v0: viewRef.current }
        }
        if (m.pan) {
          const f = toFrame(x, y)
          if (f) setView(panBy(m.v0, f.x - m.frame0.x, f.y - m.frame0.y, VB_W, VB_H))
          if (last && tap && onTap) {
            const at = toChart(x, y)
            if (at) onTap(at)
          }
        } else {
          const at = toChart(x, y)
          if (at) onDrag({ kind: m.kind, at, from: m.from, first, last })
        }
        return m
      },
      onPinch: ({ first, offset: [z], origin: [ox, oy], memo }) => {
        const p = toFrame(ox, oy)
        if (!p) return memo
        const m = (first || !memo ? { v0: viewRef.current, p0: p } : memo) as { v0: View; p0: Pt }
        const v = zoomAbout(m.v0, z / m.v0.z, m.p0, VB_W, VB_H)
        setView(panBy(v, p.x - m.p0.x, p.y - m.p0.y, VB_W, VB_H))
        return m
      },
    },
    {
      target: svgRef,
      eventOptions: { passive: false },
      pinch: { scaleBounds: { min: Z_MIN, max: Z_MAX }, from: () => [viewRef.current.z, 0] },
    },
  )

  const zoomBy = (f: number) => setView(zoomAbout(viewRef.current, f, { x: VB_W / 2, y: VB_H / 2 }, VB_W, VB_H))
  /** keep a point you are moving by keyboard on screen */
  const follow = (p: Pt) => setView(keepInView(viewRef.current, p, VB_W, VB_H))
  /** keys on the chart itself: + and − zoom, 0 resets, the arrows pan */
  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.target !== e.currentTarget) return
    const v = viewRef.current
    const step = 40
    const pans: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
    if (e.key === '+' || e.key === '=') zoomBy(1.5)
    else if (e.key === '-' || e.key === '_') zoomBy(1 / 1.5)
    else if (e.key === '0') setView(HOME_VIEW)
    else if (pans[e.key] && v.z > 1) setView(panBy(v, pans[e.key][0], pans[e.key][1], VB_W, VB_H))
    else return
    e.preventDefault()
  }
  return { svgRef, view, zoomBy, reset: () => setView(HOME_VIEW), follow, onKeyDown }
}

type ChartView = ReturnType<typeof useChartView>

/** The chart's frame: the zoomed drawing, and the zoom buttons under it. */
function ChartFrame({ cv, label, children }: { cv: ChartView; label: string; children: ReactNode }) {
  const { view } = cv
  return (
    <>
      <svg
        ref={cv.svgRef}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className={`cm-svg${view.z > 1 ? ' zoomed' : ''}`}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Plus and minus keys zoom${view.z > 1 ? `; zoomed in ${view.z.toFixed(1)} times, the arrow keys pan` : ''}.`}
        onKeyDown={cv.onKeyDown}
        onFocus={e => {
          // tabbing to a handle while zoomed in: pan it into view, so its focus ring can be seen
          const t = e.target
          if (t === e.currentTarget || !(t instanceof SVGGraphicsElement) || typeof t.getBBox !== 'function') return
          const bb = t.getBBox()
          cv.follow({ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 })
        }}
      >
        <g transform={viewTransform(view)}>
          <ChartBase />
          {children}
        </g>
      </svg>
      <div className="cm-zoom" role="group" aria-label="Zoom">
        <button type="button" className="btn-ghost cm-zoom-btn" {...ariaDisabled(view.z <= Z_MIN, () => cv.zoomBy(1 / 1.5))} aria-label="Zoom out">
          −
        </button>
        <button type="button" className="btn-ghost cm-zoom-btn" {...ariaDisabled(view.z >= Z_MAX, () => cv.zoomBy(1.5))} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="btn-text" {...ariaDisabled(view.z === 1, cv.reset)}>
          Whole chart
        </button>
        <span className="cm-zoom-hint">Pinch, or Ctrl and scroll, to zoom{view.z > 1 ? '; drag the chart to pan' : ''}.</span>
      </div>
    </>
  )
}

/* ---------------- the widget ---------------- */

type Mode = 'distance' | 'position' | 'course'

export function ChartMeasure() {
  const [mode, setMode] = useState<Mode>('distance')
  return (
    <div className="widget chartmeasure">
      <Segmented
        label="What to practise"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'distance', label: 'Measure a distance' },
          { value: 'position', label: 'Plot a position' },
          { value: 'course', label: 'Read a course' },
        ]}
      />
      {mode === 'distance' ? <DistanceTool /> : mode === 'position' ? <PositionTool /> : <CourseTool />}
    </div>
  )
}

function PairChips({ pair, onPick, label }: { pair: [MarkId, MarkId] | null; onPick: (p: [MarkId, MarkId]) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {PAIRS.map(p => (
        <button key={p.join('-')} className={`chip${pair?.join() === p.join() ? ' on' : ''}`} aria-pressed={pair?.join() === p.join()} onClick={() => onPick(p)}>
          {MARKS[p[0]].short} → {MARKS[p[1]].short}
        </button>
      ))}
    </div>
  )
}

const mid2 = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const angleOf = (a: Pt, b: Pt) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI

/** The midpoint between the dividers' points, wherever they are. */
function centreOf(lay: Lay, a: Pt, b: Pt): Pt {
  if (lay.on === 'chart') return mid2(a, b)
  if (lay.on === 'free') return lay.c
  if (lay.on === 'lat') return { x: lay.side === 'left' ? SCALES.latLeftX : SCALES.latRightX, y: lay.mid }
  return { x: lay.mid, y: SCALES.lonY }
}

function DistanceTool() {
  const reduce = useReducedMotion() ?? false
  const [pair, setPair] = useState<[MarkId, MarkId] | null>(PAIRS[0])
  const [a, setA] = useState<Pt>(MARKS.lt.at)
  const [b, setB] = useState<Pt>(MARKS.g3.at)
  const [lay, setLay] = useState<Lay>({ on: 'chart' })
  // ease the dividers between places on a button press; follow drags and keys directly
  const [glide, setGlide] = useState(true)
  const carry = useRef<Pt | null>(null)

  const spread = Math.hypot(b.x - a.x, b.y - a.y)
  const m = measureOnLatScale(F, a, b)
  const lonRead = readOnLonScale(F, a, b)
  const levelMid = (m.top + m.bottom) / 2
  const c = centreOf(lay, a, b)
  const target = lay.on === 'lat' ? [c.x, c.y, 90, spread] : lay.on === 'lon' ? [c.x, c.y, 0, spread] : [c.x, c.y, angleOf(a, b), spread]
  const [cx, cy, ang, sp] = useTween(target, { instant: !glide, reduce, wrap: [2] })
  const flip = lay.on === 'lon' || (lay.on === 'lat' && lay.side === 'right')

  const setTip = (which: 'a' | 'b', p: Pt) => {
    const other = which === 'a' ? b : a
    // the dividers open no wider than their legs allow
    if (Math.hypot(p.x - other.x, p.y - other.y) > MAX_SPREAD) return
    setPair(null)
    setLay({ on: 'chart' })
    if (which === 'a') setA(p)
    else setB(p)
  }
  const cv = useChartView(d => {
    if (d.kind === 'a' || d.kind === 'b') setTip(d.kind, clampChart(d.at))
    else if (d.kind === 'dividers') {
      if (d.first) carry.current = c
      const start = carry.current ?? c
      setLay(layDividers({ x: start.x + d.at.x - d.from.x, y: start.y + d.at.y - d.from.y }, spread, SCALES))
    } else return
    setGlide(false)
  })
  const pickPair = (p: [MarkId, MarkId]) => {
    setGlide(true)
    setPair(p)
    setLay({ on: 'chart' })
    setA(MARKS[p[0]].at)
    setB(MARKS[p[1]].at)
  }
  const place = (l: Lay) => {
    setGlide(true)
    setLay(l)
  }
  const layLat = () => place({ on: 'lat', side: 'left', mid: levelMid })
  const layLon = () => place({ on: 'lon', mid: clampSpan(mid2(a, b).x, spread, SCALES.left, SCALES.right) })
  /** Arrow keys walk the dividers along the scale they are on (or move them about the chart): a tenth of a minute, Shift a whole one. */
  const keyDividers = (e: KeyboardEvent) => {
    const t = e.shiftKey ? 1 : 0.1
    const dy = latMinutePx(F, yToLat(F, c.y)) * t
    const dx = F.k * t
    const moves: Record<string, [number, number]> = { ArrowUp: [0, -dy], ArrowDown: [0, dy], ArrowLeft: [-dx, 0], ArrowRight: [dx, 0] }
    const mv = moves[e.key]
    if (!mv) return
    e.preventDefault()
    let next: Lay
    if (lay.on === 'lat') next = mv[1] ? { ...lay, mid: clampSpan(lay.mid + mv[1], spread, SCALES.top, SCALES.bottom) } : lay
    else if (lay.on === 'lon') next = mv[0] ? { ...lay, mid: clampSpan(lay.mid + mv[0], spread, SCALES.left, SCALES.right) } : lay
    else next = layDividers({ x: c.x + mv[0], y: c.y + mv[1] }, spread, SCALES)
    setGlide(false)
    setLay(next)
    cv.follow(centreOf(next, a, b))
  }
  // read the scale the way a student would: each end to a tenth of a minute, then subtract
  const tenth = (y: number) => Math.round(yToLat(F, y) * 600) / 600
  const latMid = lay.on === 'lat' ? clampSpan(lay.mid, spread, SCALES.top, SCALES.bottom) : null
  const onLat = latMid === null ? null : { top: latMid - spread / 2, bottom: latMid + spread / 2 }
  const nm = onLat ? Math.round((tenth(onLat.top) - tenth(onLat.bottom)) * 600) / 10 : Math.round((tenth(m.top) - tenth(m.bottom)) * 600) / 10
  const offLevel = lay.on === 'lat' && Math.abs(lay.mid - levelMid) > latMinutePx(F, m.lat)
  const pairName = pair ? `${MARKS[pair[0]].name} to the ${MARKS[pair[1]].name}` : 'your two points'
  const where2 = lay.on === 'chart' ? 'on the chart, between the two points' : lay.on === 'free' ? 'carried off the points' : lay.on === 'lat' ? `on the ${lay.side} latitude scale` : 'on the longitude scale'
  // the hinge, in chart units: the dividers' grab point
  const half = Math.min(sp / 2, LEG - 2)
  const hingeLocal = Math.sqrt(LEG * LEG - half * half) * (flip ? 1 : -1)
  const rad = (ang * Math.PI) / 180
  const hinge = { x: cx - hingeLocal * Math.sin(rad), y: cy + hingeLocal * Math.cos(rad) }

  return (
    <>
      <p className="widget-sub">Set the divider points on two marks (drag them, or pick a pair). Then drag the dividers by the hinge to the latitude scale, and walk them up or down it, to read the distance.</p>
      <PairChips pair={pair} onPick={pickPair} label="Measure between" />
      <ChartFrame cv={cv} label="Practice chart with a latitude scale on both sides and a longitude scale along the top">
        {onLat && lay.on === 'lat' && <rect x={lay.side === 'left' ? F.x0 - BAND : X1} y={onLat.top} width={BAND} height={spread} fill="#1f8a4c" opacity=".35" />}
        {lay.on === 'lon' && <rect x={lay.mid - spread / 2} y={F.y0 - BAND} width={spread} height={BAND} fill="#d2232a" opacity=".3" />}
        {lay.on !== 'lat' && lay.on !== 'lon' && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b0157a" strokeWidth="1.2" strokeDasharray="4 4" />}
        <g
          data-drag="dividers"
          className="cm-handle cm-tool"
          role="button"
          tabIndex={0}
          aria-roledescription="draggable dividers"
          aria-label={`Dividers, ${where2}. Drag them by the hinge, or use the arrow keys: a tenth of a minute at a time, Shift a whole minute.`}
          onKeyDown={keyDividers}
        >
          <Dividers cx={cx} cy={cy} angle={ang} spread={sp} flip={flip} tone={lay.on === 'lat' ? 'ok' : lay.on === 'lon' ? 'bad' : 'steel'} leg={LEG} />
          <circle cx={hinge.x} cy={hinge.y} r="40" fill="transparent" />
          <circle cx={hinge.x} cy={hinge.y} r="13" className="cm-focus-ring" />
        </g>
        {lay.on === 'chart' &&
          (['a', 'b'] as const).map(k => {
            const p = k === 'a' ? a : b
            return (
              <g
                key={k}
                data-drag={k}
                className="cm-handle"
                role="button"
                tabIndex={0}
                aria-roledescription="draggable point"
                aria-label={`Divider point ${k.toUpperCase()} at ${where(p)}. Arrow keys move it a tenth of a minute; Shift and an arrow, a whole minute.`}
                onKeyDown={e => {
                  const n = nudge(p, e)
                  if (n) {
                    e.preventDefault()
                    setTip(k, n)
                    cv.follow(n)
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
      </ChartFrame>
      <div className="cm-actions">
        <button className="btn" onClick={layLat} aria-pressed={lay.on === 'lat'}>
          Lay on the latitude scale
        </button>
        <button className="btn-ghost" onClick={layLon} aria-pressed={lay.on === 'lon'}>
          Try the longitude scale
        </button>
        {lay.on !== 'chart' && (
          <button className="btn-text" onClick={() => place({ on: 'chart' })}>
            Back to the chart
          </button>
        )}
      </div>
      <div className={`cm-readout ${lay.on === 'free' ? 'chart' : lay.on}`} aria-live="polite">
        {lay.on === 'chart' && (
          <p>
            Dividers set from {pairName}. Now carry them, without changing the spread, to the latitude scale <em>level with</em> the two points (or as near as the printed scale allows).
          </p>
        )}
        {lay.on === 'free' && <p>Spread unchanged. Now lay them on the latitude scale at the left or right edge, level with the two points.</p>}
        {onLat && (
          <p>
            They span {fmtLat(yToLat(F, onLat.bottom))} to {fmtLat(yToLat(F, onLat.top))}: <strong>{nm.toFixed(1)}′ of latitude = {nm.toFixed(1)} nautical miles</strong>. One minute of latitude is one nautical mile.
            {offLevel && ' Walk them level with the two points to read it: on a Mercator chart the minutes of latitude grow towards the poles, so read the scale beside the stretch you are measuring.'}
          </p>
        )}
        {lay.on === 'lon' && (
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
  // a press on the chart (or the cross) moves the cross there; zoomed in, a mouse drag on the chart pans and a click places it
  const cv = useChartView(
    d => {
      move(clampChart(d.at))
      setDragging(!d.last)
    },
    at => move(clampChart(at)),
  )
  const fixText = `${fmtLat(minLat(f.lat))}, ${fmtLon(minLon(f.lon))}`
  return (
    <>
      <p className="widget-sub">
        Your GNSS reads <strong className="cm-fix">{fixText}</strong>. Move the cross to that position: latitude from the side scale, longitude from the top.
      </p>
      <ChartFrame cv={cv} label="Practice chart with a movable position cross">
        <line x1={F.x0 - BAND} x2={px} y1={py} y2={py} stroke="#b0157a" strokeWidth="1.4" strokeDasharray="5 4" />
        <line x1={px} x2={px} y1={F.y0 - BAND} y2={py} stroke="#b0157a" strokeWidth="1.4" strokeDasharray="5 4" />
        <rect x={F.x0 - BAND - 2} y={py - 1.5} width={BAND + 4} height="3" fill="#b0157a" />
        <rect x={px - 1.5} y={F.y0 - BAND - 2} width="3" height={BAND + 4} fill="#b0157a" />
        <g
          data-drag="cross"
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
              cv.follow(n)
            }
          }}
        >
          <circle cx={px} cy={py} r="28" fill="transparent" />
          <circle cx={px} cy={py} r="10" fill="none" stroke={hit ? '#1f8a4c' : '#b0157a'} strokeWidth="2.2" />
          <path d={`M${px - 16} ${py} H${px + 16} M${px} ${py - 16} V${py + 16}`} stroke={hit ? '#1f8a4c' : '#b0157a'} strokeWidth="1.6" />
        </g>
      </ChartFrame>
      <div className="cm-actions">
        <button
          className="btn-ghost"
          onClick={() => {
            setShown(true)
            setP(target)
            cv.follow(target)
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

/** Rules with an edge on the rose's centre slide along their length to lie inside the chart frame. */
const FRAME = { left: F.x0, top: F.y0, right: X1, bottom: Y1 }
const onRose = (r: Rules): Rules => (edgeThrough(r, ROSE, 1) === null ? r : slideWithin(r, ROSE, FRAME))

/** Keep the rules' centre on the chart. */
const clampRules = (r: Rules): Rules => ({ ...r, c: { x: Math.max(F.x0, Math.min(X1, r.c.x)), y: Math.max(F.y0, Math.min(Y1, r.c.y)) } })

/** Walk parallel rules from a course line to the compass rose and read the course on its outer (true) ring. */
function CourseTool() {
  const reduce = useReducedMotion() ?? false
  const [pair, setPair] = useState<[MarkId, MarkId]>(PAIRS[0])
  const from = MARKS[pair[0]].at
  const to = MARKS[pair[1]].at
  const [rules, setRules] = useState<Rules>(() => rulesOnLine(from, to))
  const [glide, setGlide] = useState(true)
  const start = useRef<Rules>(rules)
  const [rx, ry] = useTween([rules.c.x, rules.c.y], { instant: !glide, reduce })
  const edge = edgeThrough(rules, ROSE, 1)
  const course = bearingTrue(from, to)

  const cv = useChartView(d => {
    if (d.kind !== 'rules') return
    if (d.first) start.current = rules
    // the rules only slide, never turn; near the rose's centre an edge snaps onto it, and on letting go they settle inside the chart
    const next = snapRules(clampRules(walkRules(start.current, d.at.x - d.from.x, d.at.y - d.from.y)), ROSE)
    setGlide(d.last)
    setRules(d.last ? onRose(next) : next)
  })
  const glideTo = (r: Rules) => {
    setGlide(true)
    setRules(r)
  }
  const pickPair = (p: [MarkId, MarkId]) => {
    setPair(p)
    glideTo(rulesOnLine(MARKS[p[0]].at, MARKS[p[1]].at))
  }
  const keyRules = (e: KeyboardEvent) => {
    const t = e.shiftKey ? 10 : 2
    const moves: Record<string, [number, number]> = { ArrowUp: [0, -t], ArrowDown: [0, t], ArrowLeft: [-t, 0], ArrowRight: [t, 0] }
    const mv = moves[e.key]
    if (!mv) return
    e.preventDefault()
    const next = onRose(snapRules(clampRules(walkRules(rules, mv[0], mv[1])), ROSE, 1))
    setGlide(false)
    setRules(next)
    cv.follow(next.c)
  }
  const hits = [course, course + 180].map(d => ({ d, x: ROSE.x + ROSE_R * Math.sin((d * Math.PI) / 180), y: ROSE.y - ROSE_R * Math.cos((d * Math.PI) / 180) }))
  const A = MARKS[pair[0]].short
  const B = MARKS[pair[1]].short

  return (
    <>
      <p className="widget-sub">
        The course line from {A} to {B} is drawn. Walk the parallel rules across to the compass rose, keeping them parallel to the line, until one edge runs through the rose’s centre. Then read the outer ring, in degrees true.
      </p>
      <PairChips pair={pair} onPick={pickPair} label="Course line" />
      <ChartFrame cv={cv} label="Practice chart with a course line, parallel rules and a compass rose">
        <defs>
          <marker id="cm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="#b0157a" />
          </marker>
        </defs>
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#b0157a" strokeWidth="1.6" markerEnd="url(#cm-arrow)" />
        <g
          data-drag="rules"
          className="cm-handle cm-tool cm-rules"
          role="button"
          tabIndex={0}
          aria-roledescription="draggable parallel rules"
          aria-label={`Parallel rules, ${edge !== null ? 'with an edge through the centre of the compass rose' : 'not yet on the compass rose'}. Drag them, or walk them with the arrow keys (Shift moves further). They stay parallel to the course line.`}
          onKeyDown={keyRules}
        >
          <g transform={`translate(${rx} ${ry}) rotate(${rules.angle})`}>
            <rect x={-RULE_GAP / 2 - RULE_W - 10} y={-RULE_LEN / 2} width={RULE_GAP + 2 * RULE_W + 20} height={RULE_LEN} fill="transparent" />
            <rect x={RULE_GAP / 2} y={-RULE_LEN / 2} width={RULE_W} height={RULE_LEN} rx="2" className="cm-rule" />
            <rect x={-RULE_GAP / 2 - RULE_W} y={-RULE_LEN / 2} width={RULE_W} height={RULE_LEN} rx="2" className="cm-rule" />
            {[-RULE_LEN / 4, RULE_LEN / 4].map(y => (
              <g key={y}>
                <rect x={-RULE_GAP / 2 - RULE_W / 2} y={y - 3} width={RULE_GAP + RULE_W} height="6" rx="3" className="cm-rule-link" />
                <circle cx={-RULE_GAP / 2 - RULE_W / 2} cy={y} r="2" fill="#3a4754" />
                <circle cx={RULE_GAP / 2 + RULE_W / 2} cy={y} r="2" fill="#3a4754" />
              </g>
            ))}
            <rect x={-RULE_GAP / 2 - RULE_W - 4} y={-RULE_LEN / 2 - 4} width={RULE_GAP + 2 * RULE_W + 8} height={RULE_LEN + 8} rx="5" className="cm-focus-ring" />
            {edge !== null && <line x1={edge} x2={edge} y1={-RULE_LEN / 2} y2={RULE_LEN / 2} stroke="#1f8a4c" strokeWidth="2" />}
          </g>
        </g>
        {edge !== null &&
          hits.map((h, i) => (
            <g key={i} aria-hidden>
              <circle cx={h.x} cy={h.y} r="4" fill={i === 0 ? '#1f8a4c' : '#fff'} stroke="#1f8a4c" strokeWidth="1.6" />
            </g>
          ))}
      </ChartFrame>
      <div className="cm-actions">
        <button className="btn" onClick={() => glideTo(rulesToPoint(rules, ROSE, FRAME))}>
          Walk them to the rose
        </button>
        <button className="btn-text" onClick={() => glideTo(rulesOnLine(from, to))}>
          Back to the line
        </button>
      </div>
      <div className={`cm-readout ${edge !== null ? 'lat' : 'chart'}`} aria-live="polite">
        {edge !== null ? (
          <p>
            One edge runs through the centre of the rose. It crosses the outer ring at {fmtBearing(course)} and {fmtBearing(course + 180)}. Going from {A} to {B}, <strong>the course is {fmtBearing(course)} true</strong>.
          </p>
        ) : (
          <p>Walk the rules across to the compass rose without turning them, until one edge runs through its centre.</p>
        )}
      </div>
    </>
  )
}

export default ChartMeasure
