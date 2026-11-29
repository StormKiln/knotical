import '../reveal.css'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import type { FleetScenario, VisualSpec } from './spec'
import { giveWayList } from './fleet'
import { NO_GO, bandOf, twa } from './sailing'
import { wedge } from './NavLights'
import { bestPlan } from './heel'

/**
 * Quiz pictures that show the answer once the question has been answered (#379). The figure keeps its place in the
 * question; `Visual` swaps in the answered version and the pieces here draw what is added.
 */

/** The answer the picture plays or draws, given the picked option (reserved: today the keyed state is always shown). */
export interface Answered {
  picked?: string
}

/** Does this picture have an answered state worth showing? */
export function hasReveal(spec: VisualSpec): boolean {
  switch (spec.type) {
    case 'row':
      return !!spec.avoid
    case 'fleet':
      return !!spec.focus
    case 'lights':
    case 'pos':
    case 'range':
    case 'telltales':
    case 'turn':
      return true
    case 'channel':
      return spec.channel.answer !== undefined || !!spec.channel.range
    case 'anchorage':
      return !!spec.keyed
    case 'heel':
      return bestPlan(spec.kn) !== spec.sail
    default:
      return false
  }
}

/**
 * False for `delay` ms after mounting, then true: lets a picture start in the asked state and then move to the
 * answer. With reduced motion it is true at once, so the final state is drawn without animation.
 */
export function useSettled(reduce: boolean, delay = 600) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (reduce) return
    const t = setTimeout(() => setOn(true), delay)
    return () => clearTimeout(t)
  }, [reduce, delay])
  return reduce || on
}

const ARROW = '#e8731a'

/** Arrows from the boat the question is about to each boat it keeps clear of. */
export function FleetArrows({ scenario, focus, reduce }: { scenario: FleetScenario; focus: string; reduce: boolean }) {
  const from = scenario.boats.find(b => b.label === focus)
  if (!from) return null
  const clear = giveWayList(from, scenario.boats)
  return (
    <g className="fleet-arrows" aria-hidden>
      {clear.map((l, i) => {
        const to = scenario.boats.find(b => b.label === l)!
        const len = Math.hypot(to.x - from.x, to.y - from.y)
        const ux = (to.x - from.x) / len
        const uy = (to.y - from.y) / len
        const a = { x: from.x + ux * 34, y: from.y + uy * 34 }
        const b = { x: to.x - ux * 34, y: to.y - uy * 34 }
        const head = [`${b.x - ux * 10 - uy * 6},${b.y - uy * 10 + ux * 6}`, `${b.x},${b.y}`, `${b.x - ux * 10 + uy * 6},${b.y - uy * 10 - ux * 6}`].join(' ')
        const t = { duration: reduce ? 0 : 0.7, delay: reduce ? 0 : i * 0.5 }
        return (
          <g key={l}>
            <motion.line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeDasharray="7 6" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={t} />
            <motion.polyline points={head} fill="none" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ opacity: reduce ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ ...t, delay: t.delay + t.duration * 0.8, duration: reduce ? 0 : 0.2 }} />
          </g>
        )
      })}
    </g>
  )
}

/** On the points-of-sail picture: the no-go wedge and the band the boat sits in, centred on the boat. */
export function PosOverlay({ heading, reduce }: { heading: number; reduce: boolean }) {
  const band = bandOf(heading)
  const starboard = heading > 0 && heading < 180
  const R = 112
  const side = starboard ? wedge(band.from, band.to, R) : wedge(360 - band.to, 360 - band.from, R)
  const fade = { initial: { opacity: reduce ? 1 : 0 }, transition: { duration: reduce ? 0 : 0.6 } }
  // the label sits on the band's middle, near the rim, clear of the boat
  const mid = (((band.from + band.to) / 2) * Math.PI) / 180
  const lx = (starboard ? 1 : -1) * Math.sin(mid) * 88
  const ly = -Math.cos(mid) * 88
  const noGo = band.from === 0 && band.to === NO_GO
  return (
    <g className="pos-reveal" aria-hidden>
      {!noGo && <motion.path d={`${wedge(360 - NO_GO, 360, R)} ${wedge(0, NO_GO, R)}`} fill="#d2232a" animate={{ opacity: 0.16 }} {...fade} />}
      <motion.path d={side} fill="#1f8a4c" animate={{ opacity: 0.28 }} {...fade} transition={{ ...fade.transition, delay: reduce ? 0 : 0.4 }} />
      <text x="0" y={-R + 18} textAnchor="middle" fontSize="12" fontWeight="700" fill="#8a1b1f" fontFamily="IBM Plex Sans Condensed">
        {`No-go ±${NO_GO}°`}
      </text>
      <text x={lx} y={ly} textAnchor="middle" fontSize="12" fontWeight="700" fill="#14633a" fontFamily="IBM Plex Sans Condensed">
        {band.short}
      </text>
    </g>
  )
}

export const posRevealLabel = (heading: number) => `A sailboat seen from above with the wind from the top, on ${bandOf(heading).name.toLowerCase()}, about ${Math.round(twa(heading))} degrees off the wind. The no-go zone and this point of sail are shaded`
