import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import {
  ADVECTION_AIR,
  ADVECTION_DEW_POINT,
  NIGHT_DEW_POINT,
  NIGHT_HOURS,
  SUNRISE,
  advectedTemp,
  advectionStatus,
  clock,
  fogBankStart,
  humidity,
  landTemp,
  radiationFog,
  radiationStatus,
  saturated,
  waterTemp,
  type Sky,
} from '../../visuals/fog'
import { usePhase } from '../../lib/motion'
import '../../fog.css'

/* ---------- shared pieces ---------- */

const f1 = (t: number) => (Math.round(t * 10) / 10).toFixed(1).replace('-', '−')

/** Mix two #rrggbb colours. */
function mix(a: string, b: string, k: number) {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  const c = [0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * Math.max(0, Math.min(1, k))))
  return `#${c.map(x => x.toString(16).padStart(2, '0')).join('')}`
}

interface GaugeRow {
  label: string
  t: number
  td: number
}

/** The one idea behind every fog: the air's temperature closing on its dew point. */
function DewGauge({ rows, min, max }: { rows: GaugeRow[]; min: number; max: number }) {
  const x = (t: number) => `${((Math.max(min, Math.min(max, t)) - min) / (max - min)) * 100}%`
  const ticks: number[] = []
  for (let t = Math.ceil(min / 5) * 5; t <= max; t += 5) ticks.push(t)
  return (
    <div className="fog-gauge">
      {rows.map(r => {
        const sat = saturated(r.t, r.td)
        const lo = Math.min(r.t, r.td)
        const hi = Math.max(r.t, r.td)
        return (
          <div key={r.label} className={`fog-gauge-row${sat ? ' sat' : ''}`}>
            <p className="fog-gauge-label">
              <strong>{r.label}:</strong> air {f1(r.t)} °C, dew point {f1(r.td)} °C,{' '}
              {sat ? <span className="fog-badge">saturated: fog</span> : <span>humidity {Math.round(humidity(r.t, r.td) * 100)}%</span>}
            </p>
            <div className="fog-track" aria-hidden="true">
              <span className="fog-gap" style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }} />
              <span className="fog-mark dew" style={{ left: x(r.td) }} title="Dew point" />
              <span className="fog-mark air" style={{ left: x(r.t) }} title="Air temperature" />
            </div>
            <div className="fog-ticks" aria-hidden="true">
              {ticks.map(t => (
                <span key={t} style={{ left: x(t) }}>
                  {String(t).replace('-', '−')}°
                </span>
              ))}
            </div>
          </div>
        )
      })}
      <p className="fog-key" aria-hidden="true">
        <span className="fog-key-air" /> air temperature <span className="fog-key-dew" /> dew point
      </p>
    </div>
  )
}

/** Fog drawn as soft, overlapping puffs along the top of a layer, so it billows rather than sitting as a slab. */
function FogLayer({ x0, x1, top, bottom, density, drift, id, taper = 0 }: { x0: number; x1: number; top: number; bottom: number; density: number; drift: number; id: string; taper?: number }) {
  if (density <= 0.01 || x1 <= x0) return null
  const puffs = []
  const span = 46
  const off = ((drift % span) + span) % span
  for (let x = x0 - span + off; x < x1 + span; x += span) {
    const k = Math.sin(x * 0.07) * 0.5 + 0.5
    puffs.push(<ellipse key={x - off} cx={x} cy={top + 4} rx={34 + k * 14} ry={10 + k * 8} />)
  }
  return (
    <g className="fog-layer" style={{ opacity: Math.min(0.92, 0.25 + density * 0.7) }} filter={`url(#${id}-blur)`}>
      {/* a fog bank that is still forming starts thin and thickens downwind */}
      <path d={`M${x0} ${bottom} L${x0} ${bottom - 6} L${x0 + taper} ${top + 4} L${x1} ${top + 4} L${x1} ${bottom} Z`} />
      {puffs.filter(p => p.props.cx > x0 + 10 + taper * 0.8 && p.props.cx < x1 - 10)}
    </g>
  )
}

function Range({ label, value, min, max, step, onChange, text, hint }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; text: string; hint?: string }) {
  return (
    <label className="range">
      <span>
        {label}: <strong>{text}</strong>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} aria-valuetext={text} />
      {hint && <span className="hint">{hint}</span>}
    </label>
  )
}

/* ---------- radiation fog ---------- */

const GROUND = 'M0 150 C 70 150 140 222 230 246 L 262 250 C 276 262 364 262 378 250 L 410 246 C 500 226 570 156 640 146 L 640 300 L 0 300 Z'
const STARS = [
  [40, 30], [95, 62], [150, 22], [210, 48], [270, 18], [330, 56], [390, 28], [450, 66], [505, 24], [560, 50], [610, 30], [120, 100], [300, 96], [480, 104], [590, 92],
]
const TREES = [
  [60, 156], [100, 170], [150, 198], [500, 196], [548, 172], [596, 154],
]

function skyColours(h: number, sky: Sky): [string, string] {
  const k = (a: number, b: number) => Math.max(0, Math.min(1, (h - a) / (b - a)))
  let top = mix('#2b3f66', '#0b1730', k(0, 2))
  let low = mix('#6d7fa8', '#1d2c4f', k(0, 2))
  top = mix(top, '#4c6aa8', k(SUNRISE - 0.8, SUNRISE + 0.4))
  low = mix(low, '#f0b27e', k(SUNRISE - 0.8, SUNRISE + 0.2))
  top = mix(top, '#7fb8e3', k(SUNRISE + 0.4, SUNRISE + 2))
  low = mix(low, '#d6ecf8', k(SUNRISE + 0.2, SUNRISE + 2))
  if (sky === 'cloudy') {
    const day = k(SUNRISE - 0.5, SUNRISE + 1.5)
    top = mix(top, mix('#2a3038', '#9aa5b1', day), 0.75)
    low = mix(low, mix('#3a414b', '#c3ccd5', day), 0.75)
  }
  return [top, low]
}

function RadiationScene({ h, wind, sky, phase, label }: { h: number; wind: number; sky: Sky; phase: number; label: string }) {
  const id = useId().replace(/:/g, '')
  const c = { wind, sky }
  const fog = radiationFog(h, c)
  const [top, low] = skyColours(h, sky)
  const night = h < SUNRISE - 0.3
  const starAlpha = sky === 'clear' ? Math.max(0, Math.min(1, (SUNRISE - 0.2 - h) / 0.8)) : 0
  const sunY = 230 - Math.max(0, h - SUNRISE + 0.3) * 40
  const landTop = 250 - fog.land * 52
  const waterTop = 252 - fog.water * 64
  const lean = Math.min(14, wind * 1.1)
  return (
    <svg viewBox="0 0 640 300" className="fog-svg" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <filter id={`${id}-blur`} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <clipPath id={`${id}-air`}>
          <path d={`M0 0 H640 V300 H0 Z ${GROUND}`} clipRule="evenodd" />
        </clipPath>
      </defs>
      <rect width="640" height="300" fill={`url(#${id}-sky)`} />
      {STARS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} className="fog-star" style={{ opacity: starAlpha * (0.55 + 0.45 * Math.sin(phase * 2 + x)) }} />
      ))}
      <circle cx="560" cy={sunY} r="20" className="fog-sun" />
      {sky === 'cloudy' && (
        <g className="fog-cloud" style={{ opacity: 0.95 }}>
          {[60, 190, 330, 470, 600].map((x, i) => (
            <g key={x} transform={`translate(${x + ((phase * 3) % 40)} ${34 + (i % 2) * 14})`}>
              <ellipse rx="70" ry="18" />
              <ellipse cx="-24" cy="-10" rx="34" ry="16" />
              <ellipse cx="22" cy="-12" rx="30" ry="15" />
            </g>
          ))}
        </g>
      )}
      {/* heat radiating from the ground: straight to space under a clear sky, sent back by cloud */}
      {night &&
        [120, 320, 520].map(x => {
          const y0 = x === 320 ? 246 : x === 120 ? 196 : 200
          const reach = sky === 'clear' ? 20 : 66
          const dash = (phase * 40) % 24
          return (
            <g key={x} className={`fog-heat ${sky}`}>
              <path d={`M${x} ${y0 - 8} q 6 -12 0 -24 q -6 -12 0 -24 q 6 -12 0 -24 q -6 -12 0 -24 q 6 -12 0 -24 q -6 -12 0 -24 q 6 -12 0 -24`} style={{ strokeDashoffset: dash }} clipPath={`url(#${id}-heat-${x})`} />
              <clipPath id={`${id}-heat-${x}`}>
                <rect x={x - 12} y={reach} width="24" height={y0 - reach} />
              </clipPath>
              {sky === 'cloudy' && (
                <g className="fog-heat-back">
                  <path d={`M${x + 18} ${reach + 6} V ${y0 - 22}`} style={{ strokeDashoffset: -dash }} />
                  <path d={`M${x + 12} ${y0 - 30} L ${x + 18} ${y0 - 20} L ${x + 24} ${y0 - 30}`} />
                </g>
              )}
            </g>
          )
        })}
      {/* wind streaks */}
      {wind > 0 &&
        [118, 150, 184, 212].map((y, i) => {
          const len = 30 + wind * 3
          const x = ((phase * (30 + wind * 18) + i * 170) % 760) - 80
          return <line key={y} x1={x} y1={y} x2={x + len} y2={y} className="fog-streak" style={{ opacity: Math.min(0.8, 0.2 + wind / 15) }} />
        })}
      <path d={GROUND} className="fog-ground" />
      <path d="M262 250 C 276 262 364 262 378 250 Z" className="fog-river" />
      <path d="M270 253 h 30 M318 256 h 26 M350 252 h 18" className="fog-ripple" />
      {TREES.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y}) skewX(${-lean - Math.sin(phase * 3 + x) * (wind > 0 ? 1.5 : 0)})`} className="fog-tree">
          <rect x="-2" y="-6" width="4" height="8" />
          <path d="M0 -36 L 11 -6 H -11 Z" />
        </g>
      ))}
      <g clipPath={`url(#${id}-air)`}>
        {/* one layer pooled along the valley floor; after sunrise only the part over the cold river is left */}
        <FogLayer id={id} x0={-40} x1={680} top={landTop} bottom={300} density={fog.land} drift={phase * 4} />
        {fog.water > fog.land && <FogLayer id={id} x0={244} x1={396} top={waterTop} bottom={300} density={fog.water} drift={phase * 5} />}
      </g>
      <g className="fog-scene-label">
        <rect x="8" y="264" width="62" height="26" rx="6" />
        <text x="39" y="282" textAnchor="middle">
          {clock(h)}
        </text>
      </g>
      <text x="320" y="288" textAnchor="middle" className="fog-river-label">
        river
      </text>
    </svg>
  )
}

const MOMENTS = [
  { h: 0, label: 'Evening' },
  { h: 7.5, label: 'Before dawn' },
  { h: SUNRISE + 0.4, label: 'Sunrise' },
  { h: SUNRISE + 1.25, label: 'Morning' },
]

function Radiation({ reduce }: { reduce: boolean }) {
  const [h, setH] = useState(0)
  const [wind, setWind] = useState(0)
  const [sky, setSky] = useState<Sky>('clear')
  const [playing, setPlaying] = useState(false)
  const hRef = useRef(0)
  const phase = usePhase(!reduce)
  const skyLabel = useId()

  useEffect(() => {
    hRef.current = h
  }, [h])
  useEffect(() => {
    if (!playing || reduce) return
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const next = Math.min(NIGHT_HOURS, hRef.current + dt * 1.1)
      hRef.current = next
      setH(next)
      if (next >= NIGHT_HOURS) {
        setPlaying(false)
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, reduce])

  const c = { wind, sky }
  const status = radiationStatus(h, c)
  const fog = radiationFog(h, c)
  const play = () => {
    if (!playing && h >= NIGHT_HOURS) setH(0)
    setPlaying(p => !p)
  }
  const label = `River valley at ${clock(h)}, ${sky} sky, wind ${wind} knots. ${fog.land > 0.02 ? 'Fog over the land. ' : ''}${fog.water > 0.02 ? 'Fog over the river. ' : ''}${status}`
  return (
    <>
      <p className="widget-sub">A river valley through one night. Run the clock, then try a breeze or a cloudy sky.</p>
      <RadiationScene h={h} wind={wind} sky={sky} phase={phase} label={label} />
      <p className={`fog-status${fog.land > 0.02 || fog.water > 0.02 ? ' foggy' : ''}`} aria-live="polite">
        {status}
      </p>
      <DewGauge
        min={8}
        max={24}
        rows={[
          { label: 'Air at the ground', t: landTemp(h, c), td: NIGHT_DEW_POINT },
          { label: 'Air over the river', t: waterTemp(h, c), td: NIGHT_DEW_POINT },
        ]}
      />
      <div className="fog-controls">
        {!reduce && (
          <button type="button" className="btn" onClick={play}>
            {playing ? 'Pause the clock' : h >= NIGHT_HOURS ? 'Run the night again' : 'Run the clock'}
          </button>
        )}
        <div className="chips" role="group" aria-label="Jump to">
          {MOMENTS.map(m => (
            <button
              key={m.label}
              type="button"
              className={`chip${Math.abs(h - m.h) < 0.01 ? ' on' : ''}`}
              aria-pressed={Math.abs(h - m.h) < 0.01}
              onClick={() => {
                setPlaying(false)
                setH(m.h)
              }}
            >
              {m.label} ({clock(m.h)})
            </button>
          ))}
        </div>
      </div>
      <div className="fog-sliders">
        <Range
          label="Time"
          value={Math.round(h * 4) / 4}
          min={0}
          max={NIGHT_HOURS}
          step={0.25}
          text={clock(h)}
          onChange={v => {
            setPlaying(false)
            setH(v)
          }}
        />
        <Range label="Wind" value={wind} min={0} max={15} step={1} text={wind === 0 ? 'calm' : `${wind} knots`} onChange={setWind} />
        <div className="range">
          <span id={skyLabel}>Sky</span>
          <div className="segmented" role="group" aria-labelledby={skyLabel}>
            {(['clear', 'cloudy'] as const).map(s => (
              <button key={s} type="button" className={sky === s ? 'on' : ''} aria-pressed={sky === s} onClick={() => setSky(s)}>
                {s === 'clear' ? 'Clear' : 'Cloudy'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- advection fog ---------- */

const SHORE = 120
const KM = (640 - SHORE) / 8
const SEA = 232
const BOAT_KM = 6
const ty = (t: number) => 150 - t * 4.8

function AdvectionScene({ water, wind, phase, label }: { water: number; wind: number; phase: number; label: string }) {
  const id = useId().replace(/:/g, '')
  const start = fogBankStart(water, wind)
  const xs = start === null ? null : SHORE + start * KM
  const curve: string[] = [`M0 ${ty(ADVECTION_AIR)}`, `L${SHORE} ${ty(ADVECTION_AIR)}`]
  for (let km = 0; km <= 8.001; km += 0.25) curve.push(`L${SHORE + km * KM} ${ty(wind < 2 ? (km < 0.3 ? ADVECTION_AIR : water) : advectedTemp(km, water))}`)
  const sea = mix('#1f5f8b', '#3f9a8f', (water - 4) / 18)
  const drift = phase * (8 + wind * 5)
  const boatX = SHORE + BOAT_KM * KM
  return (
    <svg viewBox="0 0 640 300" className="fog-svg" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc3e6" />
          <stop offset="1" stopColor="#e4f2fa" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <rect width="640" height="300" fill={`url(#${id}-sky)`} />
      {/* the temperature chart drawn in the sky: the air cooling towards the water's temperature as it crosses */}
      <g className="fog-chart">
        <line x1="0" x2="640" y1={ty(ADVECTION_DEW_POINT)} y2={ty(ADVECTION_DEW_POINT)} className="fog-chart-dew" />
        <text x="634" y={ty(ADVECTION_DEW_POINT) - 6} textAnchor="end" className="fog-chart-text dew">
          dew point {ADVECTION_DEW_POINT} °C
        </text>
        <line x1={SHORE} x2="640" y1={ty(water)} y2={ty(water)} className="fog-chart-water" />
        <text x="634" y={ty(water) + 15} textAnchor="end" className="fog-chart-text">
          water {f1(water)} °C
        </text>
        <path d={curve.join(' ')} className="fog-chart-air" />
        <text x="10" y={ty(ADVECTION_AIR) + 20} className="fog-chart-text air">
          air {ADVECTION_AIR} °C
        </text>
        {xs !== null && (
          <g>
            <line x1={xs} x2={xs} y1={ty(ADVECTION_DEW_POINT)} y2={SEA - 4} className="fog-chart-drop" />
            <circle cx={xs} cy={ty(ADVECTION_DEW_POINT)} r="5" className="fog-chart-dot" />
          </g>
        )}
      </g>
      {/* warm shore */}
      <path d={`M0 ${SEA - 34} C 50 ${SEA - 40} 90 ${SEA - 20} ${SHORE + 8} ${SEA} L ${SHORE + 8} 300 L 0 300 Z`} className="fog-warmland" />
      <circle cx="28" cy="26" r="13" className="fog-sun" />
      <rect x={SHORE} y={SEA} width={640 - SHORE} height={300 - SEA} fill={sea} />
      {[0, 1, 2, 3].map(i => (
        <path key={i} d={`M${SHORE + 30 + i * 130} ${SEA + 22 + (i % 2) * 18} q 12 -5 24 0 q 12 5 24 0`} className="fog-wave" />
      ))}
      {/* wind arrows over land and water */}
      {wind >= 2 &&
        [0, 1, 2, 3].map(i => {
          const x = ((drift * 1.6 + i * 180) % 780) - 90
          return (
            <g key={i} transform={`translate(${x} ${SEA - 52 + (i % 2) * 16})`} className="fog-wind">
              <line x1="0" y1="0" x2="34" y2="0" />
              <path d="M28 -6 L 38 0 L 28 6" />
            </g>
          )
        })}
      <g transform={`translate(${boatX} ${SEA})`} className="fog-boat">
        <path d="M-20 -2 L 20 -2 L 15 6 L -15 6 Z" />
        <line x1="0" y1="-2" x2="0" y2="-44" />
        <path d="M2 -42 L 2 -6 L 22 -6 Z" className="sail" />
        <path d="M-2 -38 L -2 -6 L -16 -6 Z" className="sail" />
      </g>
      {xs !== null && <FogLayer id={id} taper={70} x0={xs} x1={640} top={SEA - Math.min(80, 30 + (8 - (start ?? 0)) * 6)} bottom={SEA + 10} density={1} drift={drift} />}
      <g className="fog-scene-label">
        <rect x="8" y={SEA + 16} width="92" height="26" rx="6" />
        <text x="54" y={SEA + 34} textAnchor="middle">
          warm shore
        </text>
      </g>
      <text x={SHORE + 8} y="294" className="fog-axis">
        0 km
      </text>
      <text x={SHORE + 4 * KM} y="294" textAnchor="middle" className="fog-axis">
        4 km
      </text>
      <text x="634" y="294" textAnchor="end" className="fog-axis">
        8 km out
      </text>
    </svg>
  )
}

function Advection({ reduce }: { reduce: boolean }) {
  const [water, setWater] = useState(8)
  const [wind, setWind] = useState(10)
  const phase = usePhase(!reduce)
  const status = advectionStatus(water, wind)
  const start = fogBankStart(water, wind)
  const atBoat = wind < 2 ? water : advectedTemp(BOAT_KM, water)
  const label = `Warm, moist air blowing from a warm shore out over water at ${f1(water)} degrees. ${status}`
  return (
    <>
      <p className="widget-sub">Warm, humid air (dew point {ADVECTION_DEW_POINT} °C) blows off a warm shore across a lake. Change the water temperature and the wind.</p>
      <AdvectionScene water={water} wind={wind} phase={phase} label={label} />
      <p className={`fog-status${start !== null ? ' foggy' : ''}`} aria-live="polite">
        {status}
      </p>
      <DewGauge
        min={0}
        max={24}
        rows={[
          { label: 'Air leaving the shore', t: ADVECTION_AIR, td: ADVECTION_DEW_POINT },
          { label: `Air at the boat, ${BOAT_KM} km out`, t: atBoat, td: ADVECTION_DEW_POINT },
        ]}
      />
      <div className="fog-sliders">
        <Range label="Water temperature" value={water} min={4} max={22} step={0.5} text={`${f1(water)} °C`} onChange={setWater} hint="Cold water: a lake in spring and early summer, or an upwelling." />
        <Range label="Wind" value={wind} min={0} max={20} step={1} text={wind === 0 ? 'calm' : `${wind} knots`} onChange={setWind} hint="The air takes a few kilometres to cool, so the bank forms offshore, then rolls on downwind for as long as the wind blows." />
      </div>
    </>
  )
}

/* ---------- steam fog ---------- */

function SteamScene({ phase, label }: { phase: number; label: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 640 220" className="fog-svg" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d7389" />
          <stop offset="1" stopColor="#c4d0db" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <rect width="640" height="220" fill={`url(#${id}-sky)`} />
      <path d="M0 150 C 60 140 100 150 130 168 L 130 220 L 0 220 Z" className="fog-frost" />
      <path d="M640 146 C 580 138 540 150 510 168 L 510 220 L 640 220 Z" className="fog-frost" />
      <rect x="130" y="168" width="380" height="52" className="fog-coldriver" />
      <g filter={`url(#${id}-blur)`} className="fog-steam">
        <rect x="132" y="158" width="376" height="14" rx="7" style={{ opacity: 0.75 }} />
        {Array.from({ length: 22 }, (_, i) => {
          const x = 142 + i * 17
          const t = (phase * 0.4 + ((i * 0.61) % 1)) % 1
          return <ellipse key={i} cx={x + Math.sin(phase * 1.3 + i) * 5 + t * 10} cy={166 - t * 84} rx={5 + t * 9} ry={14 + t * 14} style={{ opacity: Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.08)) * 0.9 }} />
        })}
      </g>
      <g className="fog-scene-label">
        <rect x="8" y="12" width="132" height="26" rx="6" />
        <text x="74" y="30" textAnchor="middle">
          air −5 °C
        </text>
        <rect x="250" y="184" width="140" height="26" rx="6" />
        <text x="320" y="202" textAnchor="middle">
          water 12 °C
        </text>
      </g>
    </svg>
  )
}

function Steam({ reduce }: { reduce: boolean }) {
  const phase = usePhase(!reduce)
  return (
    <>
      <p className="widget-sub">The other way round: very cold air over much warmer water, such as a river or lake on a frosty autumn morning.</p>
      <SteamScene phase={phase} label="Wisps of steam fog rising off a 12 degree river into minus 5 degree air on a frosty morning." />
      <p className="fog-status foggy">The warm water evaporates into the cold air faster than that air can hold it. Here the air isn’t cooled: vapour is added until its dew point rises to meet its temperature, and wisps of fog rise off the water like steam. It is usually shallow and clears as the air warms.</p>
      <DewGauge
        min={-15}
        max={15}
        rows={[
          { label: 'Cold air arriving', t: -5, td: -12 },
          { label: 'Just above the water', t: -5, td: -5 },
        ]}
      />
    </>
  )
}

/* ---------- the explainer ---------- */

const TABS = [
  { id: 'radiation', title: 'Radiation fog' },
  { id: 'advection', title: 'Advection fog' },
  { id: 'steam', title: 'Steam fog' },
] as const

/** How fog forms (#215): radiation, advection and steam fog, all from air temperature meeting the dew point. */
export default function FogFormation() {
  const reduce = !!useReducedMotion()
  const [tab, setTab] = useState(0)
  const base = useId().replace(/:/g, '')
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const key = (e: KeyboardEvent) => {
    const n = e.key === 'ArrowRight' ? tab + 1 : e.key === 'ArrowLeft' ? tab - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null
    if (n === null) return
    e.preventDefault()
    const next = (n + TABS.length) % TABS.length
    setTab(next)
    refs.current[next]?.focus()
  }
  return (
    <div className="widget fog">
      <div className="tabs" role="tablist" aria-label="Kinds of fog" onKeyDown={key}>
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={el => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.id}`}
            aria-selected={tab === i}
            aria-controls={`${base}-panel`}
            tabIndex={tab === i ? 0 : -1}
            className={tab === i ? 'on' : ''}
            onClick={() => setTab(i)}
          >
            {t.title}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${TABS[tab].id}`}>
        {tab === 0 && <Radiation reduce={reduce} />}
        {tab === 1 && <Advection reduce={reduce} />}
        {tab === 2 && <Steam reduce={reduce} />}
      </div>
    </div>
  )
}
