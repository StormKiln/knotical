import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useMorphName } from './transitionLinks'
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { SECTION_META as SECTIONS } from '../content/meta'
import { PASS, useProgress } from '../lib/progress'
import { useReadiness } from '../lib/readiness'
import { useReviewSummary } from '../lib/history'
import { Buoy } from '../visuals/Buoy'

const W = 640
const TOP = 150
const STEP = 106
const H = TOP + SECTIONS.length * STEP + 90
/** Rough rendered width of chart label text, to keep it inside the frame and clear of soundings. */
const textW = (t: string, em: number, k = 0.5) => t.length * em * k
const cx = (y: number) => 320 + Math.sin((y - TOP) / 190) * 52 + Math.sin((y - TOP) / 77) * 10
/** The channel's centre line, the recommended track. */
const TRACK = Array.from({ length: Math.ceil(H / 10) }, (_, k) => `${k ? 'L' : 'M'}${cx(k * 10).toFixed(1)} ${k * 10}`).join(' ')

/** The home chart: a channel winding upstream past one buoy per section. */
export function ChartMap() {
  const p = useProgress()
  const review = useReviewSummary()
  const weakIds = new Set(review.weakest.filter(w => (w.score ?? 0) >= 0.5).map(w => w.section))
  const [open, setOpen] = useState<number | null>(null)
  const lastFocus = useRef<Element | null>(null)
  const reduce = useReducedMotion()
  // the boat sails to the buoy "what to study next" recommends (or the harbour, for a mock exam)
  const rec = useReadiness().recommendation
  const boatIdx = rec.sectionId ? SECTIONS.findIndex(s => s.id === rec.sectionId) : -1
  const toHarbour = boatIdx < 0
  const boatY = toHarbour ? H - 124 : TOP + boatIdx * STEP

  const bank = (side: -1 | 1, off: number) => {
    let d = ''
    for (let y = 0; y <= H; y += 20) d += `${y ? 'L' : 'M'}${(cx(y) + side * off + Math.sin(y / 33 + side) * 6).toFixed(1)} ${y}`
    return d
  }
  const land = (side: -1 | 1) => `${bank(side, 210)} L${side < 0 ? 0 : W} ${H} L${side < 0 ? 0 : W} 0 Z`
  const status = (i: number) => {
    const s = SECTIONS[i]
    const best = p.best[s.id]
    return best !== undefined ? `Best ${best}%${best >= PASS ? ', passed' : ''}` : p.visited[s.id] ? 'Started' : 'Not started'
  }
  /** Where buoy i and its label sit; labels flip to the other side of the buoy rather than leave the frame. */
  const layout = (i: number) => {
    const y = TOP + i * STEP
    const green = i % 2 === 0 // odd number → port hand → green
    // heading down-page, the boat's starboard is screen-left: red left, green right
    const bx = cx(y) + (green ? 58 : -58)
    const w = Math.max(textW(SECTIONS[i].short, 23, 0.52), textW(status(i), 13.5, 0.52))
    let anchorEnd = !green
    if (!anchorEnd && bx + 34 + w > W - 10) anchorEnd = true
    else if (anchorEnd && bx - 34 - w < 10) anchorEnd = false
    const labelX = anchorEnd ? bx - 34 : bx + 34
    const box = { x0: (anchorEnd ? labelX - w : labelX) - 8, x1: (anchorEnd ? labelX : labelX + w) + 8, y0: y - 42, y1: y + 12 }
    return { y, green, bx, anchorEnd, labelX, box }
  }
  const boxes = SECTIONS.map((_, i) => layout(i).box)
  // keep depth soundings out from under the labels
  const soundings = Array.from({ length: 46 }, (_, k) => {
    const y = 60 + ((k * 137) % (H - 120))
    const side = k % 2 ? 1 : -1
    const off = 92 + ((k * 53) % 90)
    return { x: cx(y) + side * off, y, d: 4 + ((k * 7) % 40), deep: off < 120 }
  }).filter(s => !boxes.some(b => s.x > b.x0 - 14 && s.x < b.x1 && s.y > b.y0 && s.y < b.y1 + 14))

  return (
    <>
    <svg viewBox={`0 0 ${W} ${H}`} className="chartmap" role="group" aria-label="Course chart: one buoy per section">
      <defs>
        <pattern id="landhatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#d8c383" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#f7fafb" />
      {/* shallows */}
      <path d={`${bank(-1, 150)} L0 ${H} L0 0 Z`} fill="#cfe6f3" />
      <path d={`${bank(1, 150)} L${W} ${H} L${W} 0 Z`} fill="#cfe6f3" />
      <path d={bank(-1, 110)} fill="none" stroke="#7fb3d5" strokeWidth="1" strokeDasharray="1 4" strokeLinecap="round" />
      <path d={bank(1, 110)} fill="none" stroke="#7fb3d5" strokeWidth="1" strokeDasharray="1 4" strokeLinecap="round" />
      {/* drying fringe and land */}
      <path d={`${bank(-1, 196)} L0 ${H} L0 0 Z`} fill="#b9d3a0" />
      <path d={`${bank(1, 196)} L${W} ${H} L${W} 0 Z`} fill="#b9d3a0" />
      <path d={land(-1)} fill="#ebd9a6" stroke="#1c2733" strokeWidth="1.2" />
      <path d={land(1)} fill="#ebd9a6" stroke="#1c2733" strokeWidth="1.2" />
      <path d={land(-1)} fill="url(#landhatch)" opacity=".5" />
      <path d={land(1)} fill="url(#landhatch)" opacity=".5" />
      {soundings.map((s, k) => (
        <text key={k} x={s.x} y={s.y} className="sounding">
          {s.d}
        </text>
      ))}
      {/* recommended track */}
      <path d={TRACK} fill="none" stroke="#b0157a" strokeWidth="1.4" strokeDasharray="10 7" opacity=".55" />

      {/* compass rose */}
      <g transform="translate(560 78)" className="rose" aria-hidden>
        <circle r="44" fill="none" stroke="#b0157a" strokeWidth="1" />
        <circle r="36" fill="none" stroke="#b0157a" strokeWidth=".6" />
        {Array.from({ length: 36 }, (_, k) => (
          <line key={k} y1="-44" y2={k % 9 === 0 ? -30 : -40} stroke="#b0157a" strokeWidth=".8" transform={`rotate(${k * 10})`} />
        ))}
        <path d="M0 -30 L5 0 L0 30 L-5 0 Z" fill="#b0157a" opacity=".85" />
        <text y="-50" textAnchor="middle" className="rose-n">
          N
        </text>
      </g>
      <g className="chart-title">
        <text x="40" y="60" className="ct-1">
          Basic Cruising Channel
        </text>
        <text x="40" y="84" className="ct-2">
          Soundings in feet. Upstream is down the page.
        </text>
      </g>

      {/* buoys */}
      {SECTIONS.map((s, i) => {
        const { y, green, bx, anchorEnd, labelX } = layout(i)
        const best = p.best[s.id]
        const passed = (best ?? 0) >= PASS
        const anchor = anchorEnd ? 'end' : 'start'
        return (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            className={`map-buoy${passed ? ' passed' : ''}${i === boatIdx ? ' current' : ''}`}
            aria-label={`${i + 1}. ${s.short}, ${status(i)}${review.dueBySection[s.id] ? `, ${review.dueBySection[s.id]} to review` : ''}${weakIds.has(s.id) ? ', weak area' : ''}${i === boatIdx ? ', next up' : ''}`}
            onClick={e => {
              lastFocus.current = e.currentTarget
              setOpen(i)
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                lastFocus.current = e.currentTarget
                setOpen(i)
              }
            }}
          >
            <g transform={`translate(${bx - 26} ${y - 64})`}>
              <Buoy kind={green ? 'port' : 'starboard'} num={i + 1} size={86} lit={passed} />
            </g>
            {' '}
            <circle cx={bx} cy={y} r="40" fill="transparent" />
            <circle cx={bx} cy={y - 22} r="54" className="map-focus" aria-hidden />
            {(weakIds.has(s.id) || review.dueBySection[s.id] > 0) && (
              <circle cx={bx} cy={y - 22} r="34" className={`map-weak${weakIds.has(s.id) ? ' strong' : ''}`} aria-hidden />
            )}
            <text x={labelX} y={y - 16} textAnchor={anchor} className="map-label">
              {s.short}
            </text>
            {' '}
            <text x={labelX} y={y + 4} textAnchor={anchor} className="map-sub">
              {status(i)}
            </text>
            {i === boatIdx && (
              <>
                <circle cx={bx} cy={y - 22} r="44" className="map-target" aria-hidden />
              </>
            )}
          </g>
        )
      })}

      {boatIdx >= 0 && (() => {
        const { y, labelX, anchorEnd } = layout(boatIdx)
        return (
          <text x={labelX} y={y - 56} textAnchor={anchorEnd ? 'end' : 'start'} className="map-next" aria-hidden>
            Next up
          </text>
        )
      })()}

      {/* harbour */}
      <Link to="/exam" className="map-exam">
        <g transform={`translate(${cx(H - 60)} ${H - 52})`}>
          <rect x="-110" y="-50" width="220" height="100" fill="transparent" />
          {toHarbour && (
            <>
              <rect x="-104" y="-30" width="208" height="60" rx="30" className="map-target" aria-hidden />
              <text textAnchor="middle" y="-38" className="map-next" aria-hidden>
                Next up
              </text>
            </>
          )}
          <rect x="-96" y="-22" width="192" height="44" rx="22" fill="#0f3a5c" />
          <text textAnchor="middle" y="6" className="map-exam-text">
            Mock exam
          </text>
        </g>
      </Link>

      <Boat targetY={boatY} reduce={!!reduce} />
    </svg>
    <BuoySheet index={open} onClose={() => { setOpen(null); (lastFocus.current as HTMLElement | SVGElement | null)?.focus?.() }} />
    </>
  )
}

/**
 * Our boat. It sails the channel (following its bends, heading into them) to wherever the recommendation points,
 * leaving a solid line behind it on the dashed track. Under reduced motion it simply sits at the target.
 */
function Boat({ targetY, reduce }: { targetY: number; reduce: boolean }) {
  const y = useMotionValue(reduce ? targetY : TOP - 120)
  const ref = useRef<SVGGElement>(null)
  const place = (v: number) => {
    const heading = (Math.atan2(cx(v + 6) - cx(v - 6), 12) * 180) / Math.PI
    ref.current?.setAttribute('transform', `translate(${cx(v).toFixed(1)} ${(v - 6).toFixed(1)}) rotate(${(-heading).toFixed(1)})`)
  }
  useMotionValueEvent(y, 'change', place)
  useLayoutEffect(() => place(y.get()), [y])
  useEffect(() => {
    if (reduce) {
      y.set(targetY)
      return
    }
    const dist = Math.abs(targetY - y.get())
    const c = animate(y, targetY, { duration: Math.min(3.6, 0.8 + dist / 380), ease: [0.45, 0.05, 0.25, 1], delay: 0.25 })
    return () => c.stop()
  }, [targetY, reduce, y])
  const sailed = useTransform(y, [0, H], [0, 1])
  return (
    <g aria-hidden>
      <motion.path d={TRACK} fill="none" stroke="#0f3a5c" strokeWidth="3" strokeLinecap="round" opacity=".45" style={{ pathLength: sailed }} />
      <g ref={ref}>
        <g className="boat-bob">
          <path d="M0 26 C-2 60 4 90 -2 120" fill="none" stroke="#7fb3d5" strokeWidth="3" opacity=".6" transform="rotate(180)" />
          <g transform="rotate(180) scale(1.05)">
            <path d="M0 -32 C11 -20 13 6 9 28 Q0 31 -9 28 C-13 6 -11 -20 0 -32 Z" fill="#fff" stroke="#0f3a5c" strokeWidth="2" />
            <line x1="0" y1="-6" x2="0" y2="22" stroke="#0f3a5c" strokeWidth="3" strokeLinecap="round" />
            <circle cy="-6" r="2.5" fill="#b0157a" />
          </g>
        </g>
      </g>
    </g>
  )
}

/** Tap a buoy: a small sheet with the section's lessons and quiz, so a quiz is two taps from the chart. */
function BuoySheet({ index, onClose }: { index: number | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const p = useProgress()
  const due = useReviewSummary().dueBySection
  const s = index === null ? null : SECTIONS[index]
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (s && !d.open) d.showModal?.()
    if (!s && d.open) d.close()
  }, [s])
  const morph = useMorphName(s ? `/s/${s.id}` : '', 'section-morph')
  const best = s ? p.best[s.id] : undefined
  const tries = s ? (p.attempts[s.id] ?? 0) : 0
  return (
    <dialog
      ref={ref}
      className="buoy-sheet"
      aria-labelledby="buoy-sheet-title"
      onClose={onClose}
      onClick={e => {
        if (e.target === ref.current) ref.current?.close() // click on the backdrop
      }}
    >
      {s && index !== null && (
        <div className="buoy-sheet-body" style={morph ? { viewTransitionName: morph } : undefined}>
          <p className="buoy-sheet-n">Buoy {index + 1} of {SECTIONS.length}</p>
          <h2 id="buoy-sheet-title">{s.title}</h2>
          <p className="buoy-sheet-score">
            {best === undefined ? 'No quiz taken yet.' : `Best score ${best}%${best >= PASS ? ', passed' : ''}${tries > 1 ? `, ${tries} attempts` : ''}.`}
          </p>
          <div className="buoy-sheet-actions">
            <Link className="btn" to={`/s/${s.id}/quiz`}>
              Quiz
            </Link>
            <Link className="btn-ghost" to={`/s/${s.id}`}>
              Lessons
            </Link>
            {due[s.id] > 0 && (
              <Link className="btn-ghost" to="/review">
                Review {due[s.id]} due
              </Link>
            )}
          </div>
          <button className="btn-text buoy-sheet-close" onClick={() => ref.current?.close()}>
            Close
          </button>
        </div>
      )}
    </dialog>
  )
}
