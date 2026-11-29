import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useOnScreen, useReducedMotion } from '../lib/motion'
import type { RowScenario } from './spec'
import type { Avoidance } from './avoid'
import { TopBoat, WindArrow } from './TopBoat'

const STEP_MS = 45
/** where the wind arrow sits for each side the wind blows from: it starts on that edge and points across the picture (#372) */
const SIDE = { 90: 'right', 180: 'bottom', 270: 'left' } as const
const WIND_PLACE = { 0: 'translate(30 14)', 90: 'translate(384 30) rotate(90)', 180: 'translate(370 296) rotate(180)', 270: 'translate(16 280) rotate(270)' } as const

/**
 * Two boats converging, seen from above. Given `avoid`, it plays the answer once: the give-way boat's avoiding track
 * is drawn dashed and the boats follow their tracks (with reduced motion the track is drawn and the boats stay put).
 */
export function RowView({ scenario, animate = true, avoid, label }: { scenario: RowScenario; animate?: boolean; avoid?: Avoidance; label?: string }) {
  const reduce = useReducedMotion()
  // the converging boats rock only while the picture is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const hasSail = scenario.boats.some(b => b.type === 'sail')
  const steps = avoid ? Math.max(...Object.values(avoid.tracks).map(t => t.length)) : 0
  const [frame, setFrame] = useState(0)

  // the parent remounts this view (a new `key`) for each new scene or replay, so the frame starts at 0
  useEffect(() => {
    if (!avoid || reduce) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const f = Math.min(steps - 1, Math.floor((t - t0) / STEP_MS))
      setFrame(f)
      if (f < steps - 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [avoid, reduce, steps])

  const base = avoid ? `Two boats seen from above, showing the avoiding action: ${avoid.movers.length > 1 ? 'both boats alter course to starboard' : `Boat ${avoid.movers[0]} alters course and keeps clear while the other holds its course`}` : 'Two boats converging, seen from above'
  const windNote = hasSail && scenario.wind ? ` The wind blows from the ${SIDE[scenario.wind]} of the picture.` : ''
  const extra = [scenario.you && `You are at the helm of Boat ${scenario.you}`, scenario.unsure && `you can’t see which tack Boat ${scenario.unsure} is on`].filter(Boolean).join('; ')
  const aria = label ?? ((extra ? `${base}. ${extra[0].toUpperCase()}${extra.slice(1)}.` : base) + windNote)
  return (
    <svg ref={onScreenRef} viewBox="0 0 400 310" className="row-view" role="img" aria-label={aria}>
      <rect width="400" height="310" rx="12" fill="#cfe6f3" />
      {[...Array(9)].map((_, i) => (
        <path key={i} d={`M${(i * 97) % 380} ${30 + ((i * 61) % 260)} q10 -5 20 0 t20 0`} fill="none" stroke="#7fb3d5" strokeWidth="1.3" />
      ))}
      {hasSail && (
        <g transform={WIND_PLACE[scenario.wind ?? 0]}>
          <WindArrow x={0} y={0} len={54} upright={scenario.wind ?? 0} />
        </g>
      )}
      {avoid &&
        avoid.movers.map(l => {
          const t = avoid.tracks[l]
          return (
            <motion.path
              key={`track-${l}`}
              className="avoid-track"
              d={`M${t.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')}`}
              fill="none"
              stroke="#e8731a"
              strokeWidth="2.5"
              strokeDasharray="7 6"
              strokeLinecap="round"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
              transition={{ duration: reduce ? 0 : 0.4 }}
            />
          )
        })}
      {scenario.boats.map(b => {
        const r = (b.heading * Math.PI) / 180
        const dx = Math.sin(r) * 34
        const dy = -Math.cos(r) * 34
        const p = avoid?.tracks[b.label]?.[Math.min(frame, steps - 1)] ?? b
        const unsure = scenario.unsure === b.label
        return (
          <g key={b.label}>
            {scenario.you === b.label && (
              <g className="row-you">
                <circle cx={b.x} cy={b.y} r="40" fill="none" stroke="#b0157a" strokeWidth="2.5" />
                <text x={b.x} y={b.y + 56} textAnchor="middle" fontSize="14" fontWeight="700" fill="#b0157a" fontFamily="IBM Plex Sans Condensed">
                  You
                </text>
              </g>
            )}
            {unsure && (
              <text x={b.x + 30} y={b.y - 22} fontSize="22" fontWeight="700" fill="#d2232a" fontFamily="IBM Plex Sans Condensed">
                ?
              </text>
            )}
            {b.tag && (
              <text x={b.x} y={b.y + 46} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
                {b.tag}
              </text>
            )}
            <line x1={b.x} y1={b.y} x2={b.x + dx * 3.2} y2={b.y + dy * 3.2} stroke="#0f3a5c" strokeDasharray="2 6" strokeWidth="2" strokeLinecap="round" opacity={avoid ? 0.3 : 0.55} />
            {avoid ? (
              <TopBoat x={p.x} y={p.y} heading={p.heading} wind={scenario.wind} type={b.type} showSails={!unsure} label={b.label} scale={1.15} hull={b.type === 'power' ? '#fdf1d8' : '#ffffff'} />
            ) : (
              <motion.g
                initial={{ x: 0, y: 0 }}
                animate={animate && !reduce && onScreen && !scenario.you ? { x: [0, dx], y: [0, dy] } : { x: 0, y: 0 }}
                transition={{ duration: 3.2, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
              >
                <TopBoat x={b.x} y={b.y} heading={b.heading} wind={scenario.wind} type={b.type} showSails={!unsure} label={b.label} scale={1.15} hull={b.type === 'power' ? '#fdf1d8' : '#ffffff'} />
              </motion.g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
