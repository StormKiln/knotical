import { motion, useReducedMotion } from 'framer-motion'
import { SECTION_META as SECTIONS } from '../content/meta'
import { PASS, useProgress } from '../lib/progress'
import { Buoy } from '../visuals/Buoy'

const W = 640
const TOP = 150
const STEP = 106
const H = TOP + SECTIONS.length * STEP + 90
const cx = (y: number) => 320 + Math.sin((y - TOP) / 190) * 52 + Math.sin((y - TOP) / 77) * 10

/** The home chart: a channel winding upstream past one buoy per section. */
export function ChartMap() {
  const p = useProgress()
  const reduce = useReducedMotion()
  const firstOpen = SECTIONS.findIndex(s => (p.best[s.id] ?? 0) < PASS)
  const boatIdx = firstOpen === -1 ? SECTIONS.length - 1 : firstOpen
  const boatY = TOP + boatIdx * STEP

  const bank = (side: -1 | 1, off: number) => {
    let d = ''
    for (let y = 0; y <= H; y += 20) d += `${y ? 'L' : 'M'}${(cx(y) + side * off + Math.sin(y / 33 + side) * 6).toFixed(1)} ${y}`
    return d
  }
  const land = (side: -1 | 1) => `${bank(side, 210)} L${side < 0 ? 0 : W} ${H} L${side < 0 ? 0 : W} 0 Z`
  const soundings = Array.from({ length: 46 }, (_, k) => {
    const y = 60 + ((k * 137) % (H - 120))
    const side = k % 2 ? 1 : -1
    const off = 92 + ((k * 53) % 90)
    return { x: cx(y) + side * off, y, d: 4 + ((k * 7) % 40), deep: off < 120 }
  })

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chartmap" role="navigation" aria-label="Course chart: one buoy per section">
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
      <path d={Array.from({ length: Math.ceil(H / 10) }, (_, k) => `${k ? 'L' : 'M'}${cx(k * 10).toFixed(1)} ${k * 10}`).join(' ')} fill="none" stroke="#b0157a" strokeWidth="1.4" strokeDasharray="10 7" opacity=".55" />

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
        const y = TOP + i * STEP
        const green = i % 2 === 0 // odd number → port hand → green
        // heading down-page, the boat's starboard is screen-left: red left, green right
        const bx = cx(y) + (green ? 58 : -58)
        const best = p.best[s.id]
        const passed = (best ?? 0) >= PASS
        const labelX = green ? bx + 34 : bx - 34
        return (
          <a key={s.id} href={`#/s/${s.id}`} className={`map-buoy${passed ? ' passed' : ''}${i === boatIdx ? ' current' : ''}`} aria-label={`${i + 1}. ${s.title}${best !== undefined ? `, best score ${best}%` : ''}`}>
            <g transform={`translate(${bx - 26} ${y - 64})`}>
              <Buoy kind={green ? 'port' : 'starboard'} num={i + 1} size={86} lit={passed} />
            </g>
            <circle cx={bx} cy={y} r="40" fill="transparent" />
            <text x={labelX} y={y - 16} textAnchor={green ? 'start' : 'end'} className="map-label">
              {s.short}
            </text>
            <text x={labelX} y={y + 4} textAnchor={green ? 'start' : 'end'} className="map-sub">
              {best !== undefined ? `Best ${best}%${passed ? ', passed' : ''}` : p.visited[s.id] ? 'Started' : 'Not started'}
            </text>
          </a>
        )
      })}

      {/* harbour */}
      <a href="#/exam" className="map-exam">
        <g transform={`translate(${cx(H - 60)} ${H - 52})`}>
          <rect x="-96" y="-22" width="192" height="44" rx="22" fill="#0f3a5c" />
          <text textAnchor="middle" y="6" className="map-exam-text">
            Mock exam
          </text>
        </g>
      </a>

      {/* our boat */}
      <motion.g initial={reduce ? false : { y: TOP - 120 }} animate={{ y: boatY - 6 }} transition={{ type: 'spring', stiffness: 40, damping: 14, delay: 0.3 }} aria-hidden>
        <g transform={`translate(${cx(boatY)} 0)`}>
          <path d="M0 26 C-2 60 4 90 -2 120" fill="none" stroke="#7fb3d5" strokeWidth="3" opacity=".6" transform="rotate(180)" />
          <g transform="rotate(180) scale(1.05)">
            <path d="M0 -32 C11 -20 13 6 9 28 Q0 31 -9 28 C-13 6 -11 -20 0 -32 Z" fill="#fff" stroke="#0f3a5c" strokeWidth="2" />
            <line x1="0" y1="-6" x2="0" y2="22" stroke="#0f3a5c" strokeWidth="3" strokeLinecap="round" />
            <circle cy="-6" r="2.5" fill="#b0157a" />
          </g>
        </g>
      </motion.g>
    </svg>
  )
}
