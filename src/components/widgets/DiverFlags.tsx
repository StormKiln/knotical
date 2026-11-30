import { useEffect, useRef, useState } from 'react'
import { useDrag } from '@use-gesture/react'
import { AnimatePresence, motion } from 'framer-motion'
import { useOnScreen, useReducedMotion } from '../../lib/motion'
import '../../fuelDivers.css'

/*
 * Passing a dive site (course deck, Section III Part A slides 28 and 29): often only one flag is flown, and it
 * may be on a boat a long way from the divers. Slow down and give a wide berth.
 * Top-down scene, viewBox 0 0 640 320, 0.5 m per unit. Your boat crosses left to right on a straight course.
 */

export const M_PER_UNIT = 0.5
/** A wide berth for this scene: the course gives no figure, so we use 50 m from any flag or diver. */
export const WIDE_BERTH_M = 50
/** Slow, for this scene: about no-wake speed. */
export const SLOW_KN = 5

export interface DiveThing {
  id: 'boat' | 'divers-boat' | 'float' | 'divers-float'
  name: string
  x: number
  y: number
  flag?: 'alpha' | 'diver'
}

export const DIVE_SITE: DiveThing[] = [
  { id: 'boat', name: 'the dive boat flying flag A', x: 150, y: 196, flag: 'alpha' },
  { id: 'divers-boat', name: 'the dive boat’s divers, well away from their boat', x: 306, y: 168 },
  { id: 'float', name: 'the diver-down float', x: 478, y: 128, flag: 'diver' },
  { id: 'divers-float', name: 'the divers by the float', x: 496, y: 140 },
]

export const COURSE_MIN = 20
export const COURSE_MAX = 300

/** Distance in metres from a straight left-to-right course at height y to the nearest flag or diver. */
export function closestPass(courseY: number) {
  let best = DIVE_SITE[0]
  let d = Infinity
  for (const t of DIVE_SITE) {
    const dd = Math.abs(t.y - courseY)
    if (dd < d) {
      d = dd
      best = t
    }
  }
  return { thing: best, metres: Math.round(d * M_PER_UNIT) }
}

/** How far the boat's divers are from the boat (and its flag). */
export const boatToDivers = () => {
  const [b, d] = [DIVE_SITE[0], DIVE_SITE[1]]
  return Math.round(Math.hypot(b.x - d.x, b.y - d.y) * M_PER_UNIT)
}

export type PassVerdict = 'good' | 'fast' | 'close' | 'danger'

export function judgePass(courseY: number, knots: number): PassVerdict {
  const wide = closestPass(courseY).metres >= WIDE_BERTH_M
  const slow = knots <= SLOW_KN
  return wide && slow ? 'good' : wide ? 'fast' : slow ? 'close' : 'danger'
}

const VERDICT: Record<PassVerdict, { title: string; tone: string }> = {
  good: { title: 'Well done: slow, with a wide berth.', tone: 'verdict-core' },
  fast: { title: 'Wide enough, but slow down.', tone: 'verdict-cover' },
  close: { title: 'Slow, but far too close.', tone: 'verdict-cover' },
  danger: { title: 'Fast and close: you could hit a diver.', tone: 'verdict-limb' },
}

function Bubbles({ x, y, move, seed = 0 }: { x: number; y: number; move: boolean; seed?: number }) {
  // the bubbles rise only while they are on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGGElement>()
  const rising = move && onScreen
  const pts = [
    [0, 0, 3],
    [7, -4, 2.2],
    [-6, 5, 2.6],
    [4, 8, 1.8],
    [-8, -6, 1.6],
  ]
  return (
    <g aria-hidden ref={onScreenRef}>
      {pts.map(([dx, dy, r], i) =>
        rising ? (
          <motion.circle key={i} cx={x + dx} cy={y + dy} r={r} fill="#fff" stroke="#7fb3d5" strokeWidth="1" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0], scale: [0.4, 1.2, 1.5] }} transition={{ duration: 1.8, repeat: Infinity, delay: (i * 0.35 + seed) % 1.8 }} />
        ) : (
          <circle key={i} cx={x + dx} cy={y + dy} r={r} fill="#fff" stroke="#7fb3d5" strokeWidth="1" />
        ),
      )}
    </g>
  )
}

/** Small flag on a staff, hoist at (0,0). */
function MiniFlag({ kind }: { kind: 'alpha' | 'diver' }) {
  return (
    <g>
      <line x1="0" y1="0" x2="0" y2="-34" stroke="#1c2733" strokeWidth="2" />
      {kind === 'alpha' ? (
        <g transform="translate(0 -34)">
          <path d="M0 0 H12 V18 H0 Z" fill="#fff" stroke="#1c2733" strokeWidth="1" />
          <path d="M12 0 H26 L20 9 L26 18 H12 Z" fill="#1f4fa0" stroke="#1c2733" strokeWidth="1" />
        </g>
      ) : (
        <g transform="translate(0 -34)">
          <rect width="26" height="18" fill="#d2232a" stroke="#1c2733" strokeWidth="1" />
          <path d="M0 0 L5 0 L26 14 L26 18 L21 18 L0 4 Z" fill="#fff" />
        </g>
      )}
    </g>
  )
}

function DiverShape({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} opacity=".55" aria-hidden>
      <ellipse rx="10" ry="4" fill="#0f3a5c" />
      <circle cx="12" cy="0" r="3.5" fill="#0f3a5c" />
      <path d="M-10 -2 L-20 -5 M-10 2 L-20 5" stroke="#0f3a5c" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

export function DiverFlags() {
  const [course, setCourse] = useState(160)
  const [knots, setKnots] = useState(15)
  const [run, setRun] = useState(0)
  const [done, setDone] = useState<{ course: number; knots: number } | null>(null)
  const [reveal, setReveal] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const reduce = useReducedMotion()
  const move = !reduce
  const going = run > 0 && !done
  const pass = done ? closestPass(done.course) : null
  const verdict = done ? judgePass(done.course, done.knots) : null
  const duration = Math.max(2.2, 7 - knots * 0.25)

  const changeCourse = (y: number) => {
    setCourse(Math.round(Math.min(COURSE_MAX, Math.max(COURSE_MIN, y)) / 5) * 5)
    setDone(null)
    setRun(0)
  }
  // drag the course handle up or down (the range input below is the keyboard way)
  const dragCourse = useDrag(({ xy: [, y] }) => {
    const el = svg.current
    if (!el) return
    const b = el.getBoundingClientRect()
    changeCourse(((y - b.top) / b.height) * 320)
  })
  // Browsers ignore touch-action on SVG shapes: stop a touch that starts on the handle from scrolling the page.
  useEffect(() => {
    const el = svg.current
    if (!el) return
    const hold = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('.divers-handle')) e.preventDefault()
    }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])
  const go = () => {
    setDone(null)
    setRun(r => r + 1)
    if (reduce) setDone({ course, knots })
  }

  const wake = 6 + knots * 1.6
  const showDivers = reveal || !!done
  return (
    <div className="widget divers">
      <svg
        ref={svg}
        viewBox="0 0 640 320"
        className="divers-scene"
        role="img"
        aria-label={`Top-down view of a dive site. A dive boat flies flag A; its divers are about ${boatToDivers()} m away from it, with no flag of their own. Further on, divers surface beside a float with a red and white diver flag. Your boat's course passes ${closestPass(course).metres} m from the nearest flag or diver.`}
      >
        <defs>
          <linearGradient id="dv-sea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5d9cc8" />
            <stop offset="1" stopColor="#2d6f9e" />
          </linearGradient>
          <pattern id="dv-ripple" width="60" height="30" patternUnits="userSpaceOnUse">
            <path d="M0 15 q15 -6 30 0 t30 0" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="640" height="320" rx="12" fill="url(#dv-sea)" />
        <rect width="640" height="320" rx="12" fill="url(#dv-ripple)" />
        {/* 50 m berth around each flag and diver */}
        {showDivers &&
          DIVE_SITE.map(t => <circle key={t.id} cx={t.x} cy={t.y} r={WIDE_BERTH_M / M_PER_UNIT} fill="#fff" fillOpacity=".07" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="5 5" aria-hidden />)}
        {/* divers below, and their bubbles */}
        {showDivers && (
          <>
            <DiverShape x={300} y={176} angle={-20} />
            <DiverShape x={318} y={160} angle={10} />
            <DiverShape x={496} y={150} angle={160} />
          </>
        )}
        <Bubbles x={306} y={168} move={move} />
        <Bubbles x={322} y={156} move={move} seed={0.7} />
        <Bubbles x={500} y={146} move={move} seed={0.4} />
        {/* the dive boat, flag A (a rigid replica) */}
        <g transform="translate(150 196)">
          <path d="M-40 -14 L22 -14 Q44 -12 50 0 Q44 12 22 14 L-40 14 Z" fill="#f4f1ea" stroke="#1c2733" strokeWidth="2" />
          <rect x="-24" y="-9" width="26" height="18" rx="3" fill="#dfe8ee" stroke="#1c2733" strokeWidth="1.5" />
          <g transform="translate(-6 0)">
            <MiniFlag kind="alpha" />
          </g>
        </g>
        {/* the float, diver-down flag */}
        <g transform="translate(478 128)">
          <circle r="9" fill="#e8731a" stroke="#1c2733" strokeWidth="2" />
          <circle r="3.5" fill="#2d6f9e" />
          <MiniFlag kind="diver" />
        </g>
        {showDivers && (
          <g fontFamily="IBM Plex Sans Condensed, sans-serif" fontSize="13" fill="#fff" fontWeight="600" aria-hidden>
            <text x="226" y="226">
              {boatToDivers()} m from their flag
            </text>
            <line x1="176" y1="194" x2="292" y2="172" stroke="#fff" strokeWidth="1.2" strokeDasharray="3 3" />
          </g>
        )}
        {/* your course */}
        <line x1="0" y1={course} x2="640" y2={course} stroke="#fff" strokeWidth="2" strokeDasharray="8 6" opacity=".8" aria-hidden />
        <AnimatePresence>
          {!going && !done && (
            <motion.g key="handle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden>
              <g
                transform={`translate(30 ${course})`}
                className="divers-handle"
                {...dragCourse()}
              >
                <circle r="22" fill="#fff" fillOpacity=".25" />
                <path d="M0 -16 l-6 7 h12 Z M0 16 l-6 -7 h12 Z" fill="#fff" />
              </g>
            </motion.g>
          )}
        </AnimatePresence>
        {/* your boat */}
        <motion.g
          key={run}
          initial={{ x: run && move ? -30 : 30, y: course }}
          animate={{ x: run ? 604 : 30, y: course }}
          transition={{ duration: run && move ? duration : 0, ease: 'linear' }}
          onAnimationComplete={() => run && move && setDone({ course, knots })}
          // it sits on the course handle before a pass: let presses through to the handle
          pointerEvents="none"
          aria-hidden
        >
          <path d={`M-16 0 L${-16 - wake} ${-wake * 0.45} M-16 0 L${-16 - wake} ${wake * 0.45}`} stroke="#fff" strokeWidth={1.5 + knots / 8} strokeLinecap="round" opacity=".85" />
          <path d="M-16 -8 L8 -8 Q20 -6 24 0 Q20 6 8 8 L-16 8 Z" fill="#fff" stroke="#1c2733" strokeWidth="2" />
          <rect x="-8" y="-5" width="10" height="10" rx="2" fill="#b0157a" />
        </motion.g>
      </svg>

      <div className="divers-controls">
        <label className="range">
          <span>
            Your course: passes <strong>{closestPass(course).metres} m</strong> from the nearest flag or diver
          </span>
          <input type="range" min={COURSE_MIN} max={COURSE_MAX} step={5} value={course} onChange={e => changeCourse(+e.target.value)} aria-valuetext={`${closestPass(course).metres} metres from ${closestPass(course).thing.name}`} />
        </label>
        <label className="range">
          <span>
            Your speed: <strong>{knots} knots</strong>
          </span>
          <input
            type="range"
            min={2}
            max={20}
            value={knots}
            onChange={e => {
              setKnots(+e.target.value)
              setDone(null)
              setRun(0)
            }}
            aria-valuetext={`${knots} knots`}
          />
        </label>
        <div className="divers-actions">
          <button className="btn" onClick={go} disabled={going}>
            {done ? 'Go again' : 'Make the pass'}
          </button>
          <label className="toggle">
            <input type="checkbox" checked={reveal} onChange={e => setReveal(e.target.checked)} />
            <span>Show the divers and a {WIDE_BERTH_M} m berth</span>
          </label>
        </div>
      </div>

      <div aria-live="polite">
        {done && pass && verdict && (
          <div className={`hypo-card ${VERDICT[verdict].tone}`}>
            <p className="hypo-card-name">{VERDICT[verdict].title}</p>
            <p>
              At {done.knots} knots you passed {pass.metres} m from {pass.thing.name}.{' '}
              {pass.thing.id === 'divers-boat' && 'Those divers had no flag over them: the only flag was on their boat.'}
              {verdict !== 'good' && ` Slow right down (about ${SLOW_KN} knots or less, no wake) and give every flag a wide berth: divers may be far from the boat, and they surface where you can’t see them.`}
            </p>
          </div>
        )}
      </div>
      <dl className="divers-legend">
        <div>
          <dt>Flag A (International Code)</dt>
          <dd>“I have a diver down; keep well clear at slow speed.” Under the Collision Regulations (Rule 27), a small vessel engaged in diving operations shows a rigid replica at least 1 m high.</dd>
        </div>
        <div>
          <dt>Red flag, white diagonal stripe</dt>
          <dd>The recreational “divers below” flag, widely used in North America on boats and floats. A convention, not part of the Collision Regulations, but treat it the same way.</dd>
        </div>
      </dl>
      <p className="widget-note">The course gives no distance: slow down and give a wide berth. This scene counts {WIDE_BERTH_M} m or more as wide and {SLOW_KN} knots or less as slow.</p>
    </div>
  )
}
