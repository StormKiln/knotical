import { useMemo, useRef, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import '../anchoring.css'
import { TopBoat } from './TopBoat'
import { norm } from './leeShore'
import { ANCHORED, BOTTOM_AREAS, CABLE, FT, LAND, ROCK, SPOTS, VIEW, WRECK, boatPosition, chartedDepth, onLand, type Pt } from './anchorage'

/**
 * The cove for "Pick the anchorage" (#241), drawn as a small chart: soundings in feet, 6 ft and 12 ft contours,
 * bottom letters, a wreck, a rock awash, a submarine cable and two boats already at anchor with their swing circles.
 * Used by the AnchoragePicker widget and, without interaction, as a quiz picture.
 */

const INK = '#1c2733'
const MAG = '#b0157a'
const LAND_D = `M${LAND.map(p => `${p.x} ${p.y}`).join(' L')} Z`
const CABLE_D = `M${CABLE.map(p => `${p.x} ${p.y}`).join(' L')}`
/** shore distance (chart units) and rock radius at which the water reaches a depth (see chartedDepth) */
const shoreAt = (ft: number) => (ft - 0.5) / 0.03 / FT
const rockAt = (ft: number) => (ft - 0.5) / 0.05 / FT

/** Where a bottom-quality code is written: on its area, dropped below a spot letter that sits there. */
const bottomLabelAt = (a: (typeof BOTTOM_AREAS)[number]): Pt => ({
  x: a.c.x + (a.code === 'R' ? 24 : 0),
  y: a.c.y + (a.code === 'R' ? 26 : SPOTS.some(sp => Math.hypot(sp.at.x - a.c.x, sp.at.y - a.c.y) < 26) ? 34 : 4),
})

/**
 * Soundings on a staggered grid, kept clear of the symbols, the spot letters and the bottom codes. `wideOnly`
 * marks the few that sit beside the footer note, which grows over them when phone labels are enlarged (#286).
 */
const SOUNDINGS: { at: Pt; d: number; wideOnly: boolean }[] = (() => {
  const keep: Pt[] = [WRECK, ROCK, ...SPOTS.map(s => s.at), ...ANCHORED.map(b => b.at), ...BOTTOM_AREAS.map(a => a.c), ...BOTTOM_AREAS.map(bottomLabelAt), { x: 440, y: 416 }, { x: 660, y: 436 }]
  const out: { at: Pt; d: number; wideOnly: boolean }[] = []
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 12; col++) {
      const at = { x: 40 + col * 68 + (row % 2) * 34, y: 120 + row * 52 }
      if (onLand(at) || at.y > VIEW.h - 14 || (at.x > VIEW.w - 200 && at.y > VIEW.h - 60) || keep.some(k => Math.hypot(k.x - at.x, k.y - at.y) < 30)) continue
      const d = Math.round(chartedDepth(at))
      if (d >= 1) out.push({ at, d, wideOnly: at.x > VIEW.w - 240 && at.y > VIEW.h - 60 })
    }
  return out
})()

export interface AnchorageChartProps {
  wind: number
  /** spot letters to show (default all) */
  letters?: string[]
  /** the chosen spot, highlighted, with its swing circle (radius in feet) */
  chosen?: { at: Pt; radius: number; letter?: string; ok?: boolean } | null
  /** a second swing circle drawn alone, e.g. the spot the student picked beside the keyed one */
  also?: { at: Pt; radius: number } | null
  label: string
  reduce?: boolean
  onPick?: (p: Pt) => void
}

export function AnchorageChart({ wind, letters, chosen, also, label, reduce, onPick }: AnchorageChartProps) {
  const svg = useRef<SVGSVGElement>(null)
  const shown = useMemo(() => SPOTS.filter(s => !letters || letters.includes(s.id)), [letters])
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const el = svg.current
    const m = el?.getScreenCTM?.()
    if (!onPick || !el || !m) return
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const u = pt.matrixTransform(m.inverse())
    const p = { x: Math.round(u.x), y: Math.round(u.y) }
    if (!onLand(p)) onPick(p)
  }
  const t = { duration: reduce ? 0 : 0.6, ease: 'easeInOut' as const }
  const boat = chosen ? boatPosition(chosen.at, chosen.radius, wind) : null
  return (
    <svg ref={svg} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className={`anc-svg${onPick ? ' pickable' : ''}`} role="img" aria-label={label} onPointerDown={onPick ? pick : undefined}>
      <rect width={VIEW.w} height={VIEW.h} fill="#f4f9fc" />
      {/* 12 ft contour: the line of each shoal area, then the water over it, so only the outer edge of the union shows */}
      <g aria-hidden="true">
        <path d={LAND_D} fill="none" stroke="#7fb3d5" strokeWidth={shoreAt(12) * 2 + 3} strokeLinejoin="round" />
        <circle cx={ROCK.x} cy={ROCK.y} r={rockAt(12) + 1.5} fill="#7fb3d5" />
        <path d={LAND_D} fill="none" stroke="#f4f9fc" strokeWidth={shoreAt(12) * 2} strokeLinejoin="round" />
        <circle cx={ROCK.x} cy={ROCK.y} r={rockAt(12)} fill="#f4f9fc" />
        {/* 6 ft: tinted shallow water, as on a chart */}
        <path d={LAND_D} fill="none" stroke="#5b97c2" strokeWidth={shoreAt(6) * 2 + 3} strokeLinejoin="round" />
        <circle cx={ROCK.x} cy={ROCK.y} r={rockAt(6) + 1.5} fill="#5b97c2" />
        <path d={LAND_D} fill="none" stroke="#bfdcee" strokeWidth={shoreAt(6) * 2} strokeLinejoin="round" />
        <circle cx={ROCK.x} cy={ROCK.y} r={rockAt(6)} fill="#bfdcee" />
      </g>
      <path d={LAND_D} fill="#f1e3b8" stroke="#a88f55" strokeWidth="1.5" strokeLinejoin="round" />
      <g aria-hidden="true" className="anc-labels">
        {SOUNDINGS.map(s => (
          <text key={`${s.at.x},${s.at.y}`} x={s.at.x} y={s.at.y} className={`anc-sounding${s.wideOnly ? ' wide-only' : ''}`}>
            {s.d}
          </text>
        ))}
        {BOTTOM_AREAS.map(a => (
          <text key={`${a.c.x},${a.c.y}`} x={bottomLabelAt(a).x} y={bottomLabelAt(a).y} className="anc-bottom">
            {a.code}
          </text>
        ))}
        <text x="440" y="420" className="anc-bottom">
          S
        </text>
        <text x="660" y="440" className="anc-bottom">
          S
        </text>
        {/* weed */}
        <path d="M444 334 q7 -4 12 0 t12 0 M452 334 l-3 -8 M462 334 l3 -8 M504 362 q7 -4 12 0 t12 0 M512 362 l-3 -8 M522 362 l3 -8" fill="none" stroke="#3c7a45" strokeWidth="1.8" strokeLinecap="round" />
        {/* wreck */}
        <g transform={`translate(${WRECK.x} ${WRECK.y})`}>
          <path d="M-14 0 L14 0 L9 6 L-9 6 Z" fill={INK} />
          <line x1="0" y1="0" x2="7" y2="-12" stroke={INK} strokeWidth="2" />
        </g>
        <text x={WRECK.x} y={WRECK.y + 20} className="anc-feature">
          Wk
        </text>
        {/* rock awash */}
        <g transform={`translate(${ROCK.x} ${ROCK.y})`}>
          <path d="M0 -8 V8 M-8 0 H8" stroke={INK} strokeWidth="2.2" />
          {[
            [-4, -4],
            [4, -4],
            [-4, 4],
            [4, 4],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" fill={INK} />
          ))}
        </g>
        {/* submarine cable */}
        <path d={CABLE_D} fill="none" stroke={MAG} strokeWidth="2" strokeDasharray="10 4 2 4" />
        {/* between the sounding rows, so the label doesn't sit on the soundings along the cable */}
        <text x="120" y="462" className="anc-cable">
          Submarine cable
        </text>
        {/* boats already at anchor, lying downwind, with their swing circles */}
        {ANCHORED.map(b => {
          const at = boatPosition(b.at, b.r, wind)
          return (
            <g key={b.id}>
              <circle cx={b.at.x} cy={b.at.y} r={b.r / FT} fill="none" stroke={INK} strokeWidth="1.3" strokeDasharray="5 5" opacity=".55" />
              <motion.g initial={false} animate={{ x: at.x, y: at.y, rotate: norm(wind) }} transition={t}>
                <TopBoat heading={0} scale={0.36} hull="#e8eef2" showSails={false} />
              </motion.g>
            </g>
          )
        })}
        {/* north arrow, scale */}
        <g transform="translate(46 40)">
          <path d="M0 -18 L7 8 L0 3 L-7 8 Z" fill={INK} />
          <text x="0" y="24" className="anc-feature">
            N
          </text>
        </g>
        <g transform={`translate(${VIEW.w - 150} ${VIEW.h - 30})`}>
          <rect width="50" height="5" fill={INK} />
          <rect x="50" width="50" height="5" fill="#fff" stroke={INK} />
          <text x="50" y="-5" className="anc-feature">
            200 ft
          </text>
        </g>
        <text x={VIEW.w - 12} y={VIEW.h - 8} textAnchor="end" className="anc-note">
          Soundings in feet at low water
        </text>
      </g>
      {/* wind arrow: blows from `wind` towards the opposite side */}
      <g transform={`translate(${VIEW.w - 60} 60)`} aria-hidden="true">
        <circle r="44" fill="#ffffffcc" stroke="#c9d6df" />
        <motion.g initial={false} animate={{ rotate: norm(wind) }} transition={t}>
          <line x1="0" y1="-34" x2="0" y2="26" stroke="#0f3a5c" strokeWidth="3.5" />
          <path d="M-9 16 L0 30 L9 16" fill="none" stroke="#0f3a5c" strokeWidth="3.5" strokeLinejoin="round" />
        </motion.g>
        <text y="-50" className="anc-feature">
          Wind
        </text>
      </g>
      {also && <circle cx={also.at.x} cy={also.at.y} r={also.radius / FT} fill="#d2232a14" stroke="#d2232a" strokeWidth="2.2" strokeDasharray="7 5" aria-hidden="true" />}
      {chosen && boat && (
        <g aria-hidden="true">
          <motion.circle initial={false} animate={{ cx: chosen.at.x, cy: chosen.at.y, r: chosen.radius / FT }} transition={t} fill={chosen.ok ? '#1f8a4c18' : '#d2232a14'} stroke={chosen.ok ? '#1f8a4c' : '#d2232a'} strokeWidth="2.2" strokeDasharray="7 5" />
          <motion.line initial={false} animate={{ x1: chosen.at.x, y1: chosen.at.y, x2: boat.x, y2: boat.y }} transition={t} stroke={MAG} strokeWidth="1.6" />
          <motion.g initial={false} animate={{ x: boat.x, y: boat.y, rotate: norm(wind) }} transition={t}>
            <TopBoat heading={0} scale={0.4} hull="#ffffff" showSails={false} />
          </motion.g>
          <motion.g initial={false} animate={{ x: chosen.at.x, y: chosen.at.y }} transition={t}>
            <path d="M0 -9 V7 M-6 -4 H6 M-8 2 Q0 12 8 2" fill="none" stroke={MAG} strokeWidth="2.4" strokeLinecap="round" />
          </motion.g>
        </g>
      )}
      <g aria-hidden="true">
        {shown.map(s => {
          const on = chosen?.letter === s.id
          return (
            <g key={s.id} transform={`translate(${s.at.x} ${s.at.y - (on ? 24 : 0)})`} className={`anc-spot${on ? ' on' : ''}`}>
              <circle r="12" />
              <text y="5">{s.id}</text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}
