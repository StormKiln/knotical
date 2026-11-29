import { useId, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useOnScreen } from '../lib/motion'
import '../radar.css'
import { FigScroll } from '../components/FigScroll'

/*
 * Radar reflectors (Section III Part B deck, slides 21 to 24): mount one high, in the catch-rain position; the
 * octahedral type beats the tubular; a wet sail, rough seas or a badly tuned set weaken the echo; and close to a
 * big ship its narrow vertical beam can pass right over you. Our own drawings, not the deck's pictures.
 */

const INK = '#1c2733'
const NAVY = '#0f3a5c'
const UI = { fontFamily: 'IBM Plex Sans Condensed, sans-serif' } as const

/* ---------- the reflector, three ways up ---------- */

/** Octahedral reflector, three square plates meeting at the centre, drawn with one open corner facing up. */
function CatchRain({ x, y }: { x: number; y: number }) {
  const r = 34
  const pts = [...Array(6)].map((_, i) => {
    const a = ((-90 + i * 60) * Math.PI) / 180
    return [x + r * Math.cos(a), y + r * Math.sin(a)] as const
  })
  return (
    <g>
      <polygon points={pts.map(p => p.join(',')).join(' ')} fill="#dfe8ee" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {/* the upward cup: three plate edges rising from the centre */}
      <polygon points={`${x},${y} ${pts[5].join(',')} ${pts[0].join(',')} ${pts[1].join(',')}`} fill="#b9cbd8" />
      {[1, 3, 5].map(i => (
        <line key={i} x1={x} y1={y} x2={pts[i][0]} y2={pts[i][1]} stroke={INK} strokeWidth="2" />
      ))}
      {[0, 2, 4].map(i => (
        <line key={i} x1={x} y1={y} x2={pts[i][0]} y2={pts[i][1]} stroke={INK} strokeWidth="1" strokeDasharray="3 3" opacity=".6" />
      ))}
      {/* rain falling into the cup */}
      {[-10, 0, 10].map((dx, i) => (
        <path key={dx} d={`M${x + dx} ${y - r - 22 + i * 4} l-2 7`} stroke="#3a86c4" strokeWidth="2" strokeLinecap="round" />
      ))}
    </g>
  )
}

/** The same reflector balanced on a point: a diamond with its plates edge-on. */
function OnPoint({ x, y }: { x: number; y: number }) {
  const r = 34
  return (
    <g>
      <polygon points={`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`} fill="#dfe8ee" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <line x1={x} y1={y - r} x2={x} y2={y + r} stroke={INK} strokeWidth="2" />
      <line x1={x - r} y1={y} x2={x + r} y2={y} stroke={INK} strokeWidth="2" />
      <polygon points={`${x},${y - r} ${x + r},${y} ${x},${y}`} fill="#b9cbd8" />
    </g>
  )
}

function Tubular({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 10} y={y - 40} width="20" height="80" rx="10" fill="#f2f6f8" stroke={INK} strokeWidth="2" />
      {[-24, -8, 8, 24].map(dy => (
        <path key={dy} d={`M${x - 8} ${y + dy} l16 -6`} stroke="#8a97a3" strokeWidth="1.5" />
      ))}
    </g>
  )
}

function Mark({ x, y, ok }: { x: number; y: number; ok: 'yes' | 'no' | 'weak' }) {
  const fill = ok === 'yes' ? '#1f8a4c' : ok === 'no' ? '#d2232a' : '#b07a00'
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="13" fill={fill} />
      {ok === 'yes' && <path d="M-6 0 l4 5 l8 -10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
      {ok === 'no' && <path d="M-5 -5 l10 10 M5 -5 l-10 10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
      {ok === 'weak' && <path d="M-6 0 h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
    </g>
  )
}

/** Mounting: catch-rain vs on a point vs tubular, and at least 4 m up. */
export function ReflectorMounting() {
  return (
    <svg viewBox="0 0 640 260" className="radar-mount" role="img" aria-label="Radar reflector mounting. An octahedral reflector in the catch-rain position, with an open corner facing up: correct. The same reflector balanced on a point: wrong. A tubular reflector: works, but gives a much smaller echo. On the boat, the reflector hangs high in the rigging, at least 4 metres up.">
      <rect width="640" height="260" rx="12" fill="#f7fafb" />
      {/* the boat and height marker */}
      <rect y="214" width="640" height="46" fill="#cfe6f3" />
      <path d="M470 214 L620 214 L606 230 Q545 238 486 230 Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <line x1="540" y1="214" x2="540" y2="24" stroke={INK} strokeWidth="3" />
      <path d="M540 30 L540 206 L604 206 Z" fill="#fff" stroke={INK} strokeWidth="1.5" opacity=".9" />
      <line x1="540" y1="96" x2="568" y2="96" stroke={INK} strokeWidth="2" />
      <g transform="translate(524 92) scale(.42)">
        <CatchRain x={0} y={0} />
      </g>
      <g stroke={NAVY} strokeWidth="1.5">
        <line x1="482" y1="92" x2="482" y2="214" />
        <path d="M476 98 l6 -8 l6 8 M476 208 l6 8 l6 -8" fill="none" />
        <line x1="476" y1="92" x2="506" y2="92" strokeDasharray="3 3" />
      </g>
      <g {...UI} fill={NAVY} textAnchor="end">
        <text x="474" y="150" fontSize="16" fontWeight="700">
          4 m +
        </text>
        <text x="474" y="168" fontSize="12">
          off the water
        </text>
      </g>

      {/* three reflectors */}
      <CatchRain x={80} y={110} />
      <OnPoint x={210} y={110} />
      <Tubular x={330} y={110} />
      <Mark x={110} y={68} ok="yes" />
      <Mark x={240} y={68} ok="no" />
      <Mark x={354} y={68} ok="weak" />
      <g {...UI} textAnchor="middle" fill={NAVY}>
        <text x="80" y="170" fontSize="15" fontWeight="700">
          Catch-rain
        </text>
        <text x="80" y="187" fontSize="12">
          open corner up
        </text>
        <text x="210" y="170" fontSize="15" fontWeight="700">
          On a point
        </text>
        <text x="210" y="187" fontSize="12">
          weak echo
        </text>
        <text x="330" y="170" fontSize="15" fontWeight="700">
          Tubular
        </text>
        <text x="330" y="187" fontSize="12">
          much smaller echo
        </text>
      </g>
    </svg>
  )
}

/* ---------- the ship's radar beam ---------- */

/** Beam geometry in the side view (viewBox 0 0 640 250). The vertical spread is exaggerated so it fits. */
export const BEAM = { antennaX: 560, antennaY: 62, water: 214, reflectorUp: 26, halfSlope: 0.36 }

/** Is a reflector at this x (side view) inside the ship's beam? Close in, the beam passes over it. */
export function inBeam(boatX: number) {
  const dx = BEAM.antennaX - boatX
  const lower = BEAM.antennaY + dx * BEAM.halfSlope
  return lower >= BEAM.water - BEAM.reflectorUp
}

/** The nearest x at which the beam still reaches the reflector. */
export const beamEdgeX = () => BEAM.antennaX - (BEAM.water - BEAM.reflectorUp - BEAM.antennaY) / BEAM.halfSlope

/** Echo strength on the ship's screen, 0 to 1. */
export function echo(boatX: number, wetSail: boolean, rough: boolean) {
  if (!inBeam(boatX)) return 0
  return (wetSail ? 0.35 : 1) * (rough ? 0.45 : 1)
}

function Screen({ strength, range, rough }: { strength: number; range: number; rough: boolean }) {
  // the sweep turns only while the screen is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const reduce = useReducedMotion() || !onScreen
  const id = useId().replace(/:/g, '')
  return (
    <svg ref={onScreenRef} viewBox="-60 -60 120 120" className="radar-screen" role="img" aria-label={strength === 0 ? 'The ship’s radar screen: no echo from your boat.' : strength < 0.5 ? 'The ship’s radar screen: a faint echo from your boat.' : 'The ship’s radar screen: a clear echo from your boat.'}>
      <defs>
        <radialGradient id={`${id}-g`}>
          <stop offset="0" stopColor="#0f3a2a" />
          <stop offset="1" stopColor="#061a12" />
        </radialGradient>
        <linearGradient id={`${id}-sw`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6dff9b" stopOpacity="0" />
          <stop offset="1" stopColor="#6dff9b" stopOpacity=".55" />
        </linearGradient>
      </defs>
      <circle r="56" fill={`url(#${id}-g)`} stroke="#34465a" strokeWidth="4" />
      {[18, 36].map(r => (
        <circle key={r} r={r} fill="none" stroke="#6dff9b" strokeOpacity=".25" />
      ))}
      <line x1="0" y1="-54" x2="0" y2="54" stroke="#6dff9b" strokeOpacity=".2" />
      <line x1="-54" y1="0" x2="54" y2="0" stroke="#6dff9b" strokeOpacity=".2" />
      {rough &&
        [...Array(14)].map((_, i) => {
          const a = i * 2.4
          const r = 6 + (i % 4) * 4
          return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="1.6" fill="#6dff9b" opacity=".55" />
        })}
      {strength > 0 && <circle cx={-range} cy="0" r={3 + strength * 3} fill="#b6ffcb" opacity={0.25 + strength * 0.75} />}
      {!reduce && (
        <g>
          <path d="M0 0 L0 -54 A54 54 0 0 1 20 -50 Z" fill={`url(#${id}-sw)`} />
          <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3s" repeatCount="indefinite" />
        </g>
      )}
      <circle r="2.5" fill="#6dff9b" />
    </svg>
  )
}

const MIN_X = 40
const MAX_X = 420

/** Side view: a ship's narrow vertical radar beam passes over a small boat close by. */
export function RadarBeam() {
  const [x, setX] = useState(120)
  const [wet, setWet] = useState(false)
  const [rough, setRough] = useState(false)
  const reduce = useReducedMotion()
  // the pulsing beam, antenna and echo ring loop only while the picture is on screen
  const [onScreenRef, onScreen] = useOnScreen<SVGSVGElement>()
  const still = reduce || !onScreen
  const { antennaX: ax, antennaY: ay, water } = BEAM
  const lowerAt = (bx: number) => ay + (ax - bx) * BEAM.halfSlope
  const upperAt = (bx: number) => ay - (ax - bx) * BEAM.halfSlope
  const hit = inBeam(x)
  const e = echo(x, wet, rough)
  const near = Math.round((ax - x) / 2)
  const verdict = !hit ? 'Too close: the beam passes over you. The ship’s radar can’t see you, however good your reflector.' : e < 0.5 ? 'In the beam, but the echo is weak.' : 'In the beam: a clear echo.'
  return (
    <div className="radar-beam">
      <div className="radar-beam-row">
        <svg ref={onScreenRef} viewBox="0 0 640 250" className="radar-side" role="img" aria-label={`Side view. A ship's radar beam is narrow in the vertical plane and fans out from the antenna high on the ship. Your sailboat is ${hit ? 'inside the beam' : 'close to the ship, under the beam'}.`}>
          <defs>
            <linearGradient id="rb-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#eef5fa" />
              <stop offset="1" stopColor="#cfe6f3" />
            </linearGradient>
            <linearGradient id="rb-beam" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#b0157a" stopOpacity=".45" />
              <stop offset="1" stopColor="#b0157a" stopOpacity=".08" />
            </linearGradient>
          </defs>
          <rect width="640" height="250" rx="12" fill="url(#rb-sky)" />
          {/* the beam: narrow vertically, fanning out from the antenna */}
          <motion.polygon
            points={`${ax},${ay} 0,${upperAt(0)} 0,${lowerAt(0)}`}
            fill="url(#rb-beam)"
            initial={false}
            animate={still ? { opacity: 1 } : { opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 2.4, repeat: still ? 0 : Infinity }}
          />
          <line x1={ax} y1={ay} x2="0" y2={lowerAt(0)} stroke="#b0157a" strokeWidth="1.5" strokeDasharray="5 4" />
          <rect y={water} width="640" height={250 - water} fill="#5d9cc8" />
          {/* under the beam, close to the ship */}
          <text x={(beamEdgeX() + 470) / 2 + 10} y={lowerAt((beamEdgeX() + 470) / 2) + 36} textAnchor="middle" fontSize="13" fill={NAVY} {...UI}>
            under the beam: unseen
          </text>
          {/* the ship */}
          <path d="M470 214 L470 160 L640 160 L640 214 Z" fill="#34465a" />
          <path d="M470 214 L470 160 L456 160 Q452 190 470 214 Z" fill="#34465a" />
          <rect x="520" y="104" width="80" height="56" fill="#f2f6f8" stroke={INK} strokeWidth="2" />
          {[530, 550, 570, 586].map(wx => (
            <rect key={wx} x={wx} y="112" width="10" height="8" fill="#0f3a5c" />
          ))}
          <line x1={ax} y1="104" x2={ax} y2={ay + 4} stroke={INK} strokeWidth="3" />
          <motion.rect key={still ? 'still' : 'turning'} x={ax - 16} y={ay - 3} width="32" height="6" rx="2" fill={INK} animate={still ? undefined : { scaleX: [1, 0.2, 1] }} transition={{ duration: 1.6, repeat: Infinity }} style={{ originX: `${ax}px` }} />
          {/* your boat with its reflector */}
          <motion.g initial={false} animate={{ x }} transition={{ duration: reduce ? 0 : 0.3 }}>
            <path d="M-26 214 L26 214 L20 224 L-20 224 Z" fill="#fff" stroke={INK} strokeWidth="1.5" />
            <line x1="0" y1="214" x2="0" y2="170" stroke={INK} strokeWidth="2" />
            <path d="M2 172 L2 210 L22 210 Z" fill={wet ? '#9fb3c2' : '#fff'} stroke={INK} strokeWidth="1" />
            <g transform={`translate(-6 ${water - BEAM.reflectorUp})`}>
              <polygon points="0,-6 6,0 0,6 -6,0" fill={hit ? '#ffd23f' : '#dfe8ee'} stroke={INK} strokeWidth="1.2" />
            </g>
            {hit && !still && <motion.circle cx="-6" cy={water - BEAM.reflectorUp} fill="none" stroke="#b0157a" strokeWidth="1.5" initial={{ r: 4, opacity: 0.9 }} animate={{ r: 18, opacity: 0 }} transition={{ duration: 1.2, repeat: Infinity }} />}
          </motion.g>
          <text x="12" y="22" fontSize="12" fill="#4a5967" {...UI}>
            Vertical spread exaggerated to fit
          </text>
        </svg>
        <div className="radar-screen-wrap">
          <Screen strength={e} range={Math.min(50, (near / 260) * 50)} rough={rough} />
          <p className="radar-screen-cap">Ship’s radar</p>
        </div>
      </div>
      <label className="range">
        <span>
          Slide right to close in on the ship: <strong>{hit ? 'in the beam' : 'under the beam'}</strong>
        </span>
        <input type="range" min={MIN_X} max={MAX_X} value={x} onChange={e => setX(+e.target.value)} aria-valuetext={hit ? 'Farther off: inside the beam' : 'Close to the ship: under the beam'} />
      </label>
      <div className="radar-toggles">
        <label className="toggle">
          <input type="checkbox" checked={wet} onChange={e => setWet(e.target.checked)} />
          <span>Wet sail in the way</span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={rough} onChange={e => setRough(e.target.checked)} />
          <span>Rough sea (clutter)</span>
        </label>
      </div>
      <p className={`radar-verdict${hit && e >= 0.5 ? ' ok' : ' warn'}`} aria-live="polite">
        {verdict}
        {wet && hit && ' A wet sail between the reflector and the ship soaks up the signal.'}
        {rough && hit && ' Rough seas, heavy weather or a badly tuned set can bury it in clutter.'}
      </p>
    </div>
  )
}

/** The radar-reflector figure for the hazards lesson. */
export function RadarReflector() {
  return (
    <figure className="figure radar-fig">
      <FigScroll min={460} label="Reflector mounting">
        <ReflectorMounting />
      </FigScroll>
      <RadarBeam />
      <figcaption>
        Mount the reflector high, in the catch-rain position; an octahedral or panel type beats a tubular one. Your Section III Part B slides say 4 m off the water; your Section II slides say 4 m above the deck. Don’t depend on it blindly: a wet sail, rough seas or poor radar tuning weaken the echo, and close to a big ship its narrow beam can pass right over you.
      </figcaption>
    </figure>
  )
}
