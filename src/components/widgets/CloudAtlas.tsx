import { useEffect, useId, useRef, useState } from 'react'
import { motion, type Transition } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { BAND_ORDER, CLOUD, CLOUD_BANDS, CLOUDS, FAIR_DAY, LIFE_CYCLE, NIMBOSTRATUS_NOTE, OUTLOOKS, type CloudId, type Outlook } from '../../content/clouds'
import { Bolt, CloudPicture, SkyScene } from '../../visuals/CloudAtlas'

/* ============ the cloud explorer (#212) ============ */

const TONE: Record<Outlook, string> = { fair: 'ok', change: 'warn', rain: 'rain', storm: 'bad' }

/** Tap a cloud (or pick it from the bands below) to see what it looks like and what it tells a sailor. */
export function CloudExplorer() {
  const reduce = !!useReducedMotion()
  const [sel, setSel] = useState<CloudId>('cumulus')
  const c = CLOUD[sel]
  return (
    <div className="widget cloud-x">
      <p className="widget-sub">Tap a cloud, or choose one below, to see what it looks like and what it tells you about the day ahead.</p>
      <div className="ca-frame">
        <SkyScene selected={sel} names onPick={setSel} drift={!reduce} />
      </div>
      <div className="ca-pick">
        {BAND_ORDER.map(b => (
          <div key={b} className={`ca-pick-band ca-pick-${b}`} role="group" aria-labelledby={`ca-band-${b}`}>
            <p className="ca-pick-h" id={`ca-band-${b}`}>
              {CLOUD_BANDS[b].name} <span>{CLOUD_BANDS[b].height}</span>
            </p>
            <div className="chips">
              {CLOUDS.filter(x => x.band === b).map(x => (
                <button key={x.id} type="button" className={`chip${sel === x.id ? ' on' : ''}`} aria-pressed={sel === x.id} onClick={() => setSel(x.id)}>
                  {x.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={`ca-card ws-readout ${TONE[c.outlook]}`} aria-live="polite">
        <div className="ca-card-pic">
          <CloudPicture id={sel} label={`Close-up of ${c.name.toLowerCase()}`} />
        </div>
        <div className="ca-card-text">
          <p className="ws-cat">
            {c.name} <span className={`ca-badge ca-badge-${c.outlook}`}>{OUTLOOKS[c.outlook].label}</span>
          </p>
          <p className="ca-card-band">
            {CLOUD_BANDS[c.band].name}: {CLOUD_BANDS[c.band].height}
          </p>
          <p>
            <strong>Looks like:</strong> {c.looks}
          </p>
          <p>
            <strong>For a sailor:</strong> {c.signal}
          </p>
          {sel === 'nimbostratus' && <p className="ca-note">{NIMBOSTRATUS_NOTE}</p>}
        </div>
      </div>
    </div>
  )
}

/* ============ the cumulus life cycle (slides 7–10) ============ */

const W = 640
const H = 400
const BASE = 292
const SEA = 330
const CX = 400
const N = 26

/** One puff layout, spread over a dome; every stage reuses it, so the cloud grows rather than jumps. */
const PUFFS = (() => {
  let a = 1234567
  const r = () => {
    a = (a * 16807) % 2147483647
    return a / 2147483647
  }
  return Array.from({ length: N }, (_, i) => ({ v: Math.pow(i / (N - 1), 0.85), u: (r() * 2 - 1) * 0.85, s: 0.78 + r() * 0.44 }))
})()

type Day = 'storm' | 'fair'
interface Shape {
  w: number
  h: number
  rad: number
  opacity: number
}
const SHAPES: Record<Day, Shape[]> = {
  storm: [
    { w: 110, h: 50, rad: 20, opacity: 1 },
    { w: 150, h: 160, rad: 28, opacity: 1 },
    { w: 210, h: 196, rad: 36, opacity: 1 },
  ],
  fair: [
    { w: 110, h: 50, rad: 20, opacity: 1 },
    { w: 132, h: 66, rad: 23, opacity: 1 },
    { w: 70, h: 24, rad: 13, opacity: 0.55 },
  ],
}

const f1 = (n: number) => Math.round(n * 10) / 10

function puffAt(p: (typeof PUFFS)[number], s: Shape) {
  const spread = Math.sqrt(Math.max(0, 1 - p.v * p.v))
  // puffs out on the flanks are smaller, so the cloud stays one body instead of throwing off balls
  return { cx: CX + p.u * (s.w / 2) * spread * 0.76, cy: BASE - p.v * s.h, r: p.s * s.rad * (1 - p.v * 0.18) * (1 - 0.5 * Math.abs(p.u) * (1 - p.v)) }
}

const SKY: Record<Day, [string, string][]> = {
  storm: [
    ['#5f93c2', '#d9eaf5'],
    ['#7c9fbd', '#dfe6ea'],
    ['#4a5b6e', '#a9b4bd'],
  ],
  fair: [
    ['#5f93c2', '#d9eaf5'],
    ['#5a90c2', '#e2eef6'],
    ['#7d8fbf', '#f6d9b4'],
  ],
}
const SUN: [number, number][] = [
  [170, 86],
  [300, 56],
  [520, 132],
]

/** A small sloop, side on: sails up, or lowered and furled in the storm. */
function Sloop({ down, t }: { down: boolean; t: Transition }) {
  return (
    <g transform={`translate(150 ${SEA - 2})`}>
      <path d="M-34 0 L34 0 L26 12 L-24 12 Z" fill="#ffffff" stroke="#1c2733" strokeWidth="1.4" strokeLinejoin="round" />
      <line x1="0" y1="0" x2="0" y2="-66" stroke="#1c2733" strokeWidth="1.8" />
      <motion.g style={{ originY: 1, originX: 0.5 }} initial={false} animate={{ scaleY: down ? 0.06 : 1, opacity: down ? 0.9 : 1 }} transition={t}>
        <path d="M2 -64 L2 -6 L30 -6 Z" fill="#f7f3e8" stroke="#1c2733" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M-2 -62 L-2 -4 L-30 -4 Z" fill="#f7f3e8" stroke="#1c2733" strokeWidth="1.1" strokeLinejoin="round" />
      </motion.g>
    </g>
  )
}

/** Watch a cumulus grow through a summer day: on a fair day it fades by evening, on a stormy one it becomes a thunderstorm. */
export function CumulusLifeCycle() {
  const reduce = !!useReducedMotion()
  const [day, setDay] = useState<Day>('storm')
  const [stage, setStage] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (!playing || stage >= 2) return
    timer.current = window.setTimeout(() => {
      setStage(stage + 1)
      if (stage + 1 >= 2) setPlaying(false)
    }, reduce ? 2200 : 2800)
    return () => window.clearTimeout(timer.current)
  }, [playing, stage, reduce])

  const t: Transition = reduce ? { duration: 0 } : { duration: 2.2, ease: [0.4, 0, 0.2, 1] }
  const shape = SHAPES[day][stage]
  const storm = day === 'storm'
  const cb = storm && stage === 2
  const [skyTop, skyBottom] = SKY[day][stage]
  const step = storm ? LIFE_CYCLE[stage] : FAIR_DAY[stage]
  const name = storm ? CLOUD[LIFE_CYCLE[stage].id].name : FAIR_DAY[stage].name
  const tone = cb ? 'bad' : storm && stage === 1 ? 'warn' : 'ok'
  const label = `${step.time}, ${storm ? 'a thunderstorm day' : 'a fair day'}: ${name.toLowerCase()} over the water${cb ? ', with an anvil top, heavy rain, lightning and a dark line of gusts on the water; the boat has its sails down' : ''}.`

  const play = () => {
    if (playing) return setPlaying(false)
    if (stage >= 2) setStage(0)
    setPlaying(true)
  }
  const ids = `ca-life-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <div className="widget cloud-life">
      <p className="widget-sub">Play a summer day and watch the cumulus. Most days they fade by evening; on a hot, humid one they keep growing.</p>
      <Segmented
        label="Which day"
        value={day}
        onChange={d => {
          setPlaying(false)
          setDay(d)
          setStage(0)
        }}
        options={[
          { value: 'storm', label: 'Thunderstorm day' },
          { value: 'fair', label: 'Fair day' },
        ]}
      />
      <svg viewBox={`0 0 ${W} ${H}`} className="ca-life-svg" role="img" aria-label={label}>
        <defs>
          <linearGradient id={`${ids}-sky`} x1="0" y1="0" x2="0" y2="1">
            <motion.stop offset="0" initial={false} animate={{ stopColor: skyTop }} transition={t} />
            <motion.stop offset="1" initial={false} animate={{ stopColor: skyBottom }} transition={t} />
          </linearGradient>
          <linearGradient id={`${ids}-body`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2={BASE}>
            <stop offset="0" stopColor="#ffffff" />
            <motion.stop offset="0.55" initial={false} animate={{ stopColor: cb ? '#c5ced8' : '#f1f5f9' }} transition={t} />
            <motion.stop offset="1" initial={false} animate={{ stopColor: cb ? '#465466' : storm && stage === 1 ? '#8f9eae' : '#b9c7d4' }} transition={t} />
          </linearGradient>
          <linearGradient id={`${ids}-shade`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2={BASE}>
            <motion.stop offset="0" initial={false} animate={{ stopColor: cb ? '#9aa8b8' : '#c9d5e1' }} transition={t} />
            <motion.stop offset="1" initial={false} animate={{ stopColor: cb ? '#334052' : storm && stage === 1 ? '#6f8093' : '#93a5b8' }} transition={t} />
          </linearGradient>
          <linearGradient id={`${ids}-sea`} x1="0" y1="0" x2="0" y2="1">
            <motion.stop offset="0" initial={false} animate={{ stopColor: cb ? '#2f4a60' : '#3f6f93' }} transition={t} />
            <stop offset="1" stopColor="#0f3a5c" />
          </linearGradient>
          <radialGradient id={`${ids}-sun`}>
            <stop offset="0" stopColor="#fff9e0" />
            <stop offset="0.5" stopColor="#ffe08a" />
            <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${ids}-anvil`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#aab6c3" />
          </linearGradient>
          <linearGradient id={`${ids}-gust`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#16263a" stopOpacity="0" />
            <stop offset="0.18" stopColor="#16263a" stopOpacity="1" />
          </linearGradient>
          <clipPath id={`${ids}-base`}>
            <rect x="0" y="0" width={W} height={BASE} />
          </clipPath>
        </defs>
        <rect width={W} height={SEA} fill={`url(#${ids}-sky)`} />
        <motion.g initial={false} animate={{ x: SUN[stage][0], y: SUN[stage][1], opacity: cb ? 0.15 : 1 }} transition={t}>
          <circle r="40" fill={`url(#${ids}-sun)`} />
          <circle r="15" fill="#fff3c4" stroke="#e5b93b" strokeWidth="1.4" />
        </motion.g>

        {/* the anvil: the tower hits the top of the weather and spreads downwind */}
        <motion.path
          d={`M${CX - 70} 70 C${CX - 92} 58 ${CX - 70} 38 ${CX - 30} 34 C${CX + 40} 26 ${CX + 150} 24 ${CX + 228} 34 C${CX + 236} 44 ${CX + 222} 54 ${CX + 200} 58 C${CX + 140} 64 ${CX + 90} 74 ${CX + 60} 96 C${CX + 20} 118 ${CX - 40} 100 ${CX - 70} 70 Z`}
          fill={`url(#${ids}-anvil)`}
          stroke="#6c8096"
          strokeWidth="1.4"
          style={{ originX: '30%', originY: '100%' }}
          initial={false}
          animate={{ opacity: cb ? 1 : 0, scaleX: cb ? 1 : 0.2, scaleY: cb ? 1 : 0.4 }}
          transition={t}
        />

        {/* showers: light under the towering cumulus, heavy under the cumulonimbus */}
        <motion.g initial={false} animate={{ opacity: cb ? 0.85 : storm && stage === 1 ? 0.4 : 0 }} transition={t} className="ca-life-rain">
          {Array.from({ length: 30 }, (_, i) => {
            const x = CX - 90 + i * 6.2 + ((i * 37) % 5)
            const len = 26 + ((i * 53) % 18)
            return i % 4 === 3 ? null : <line key={i} x1={x} y1={BASE + 2} x2={x - 6} y2={BASE + len + (cb ? 18 : 0)} stroke="#4f6073" strokeWidth="1.6" strokeLinecap="round" />
          })}
        </motion.g>

        {/* the cloud: an outline layer, the shaded undersides, then each puff's sunlit face, all clipped to a flat base */}
        <motion.g clipPath={`url(#${ids}-base)`} initial={false} animate={{ opacity: shape.opacity }} transition={t}>
          {PUFFS.map((p, i) => (
            <motion.circle key={`o${i}`} initial={false} animate={{ ...puffAt(p, shape), r: puffAt(p, shape).r + 1.6 }} transition={t} fill="#6c8096" />
          ))}
          {PUFFS.map((p, i) => (
            <motion.circle key={`s${i}`} initial={false} animate={puffAt(p, shape)} transition={t} fill={`url(#${ids}-shade)`} />
          ))}
          <motion.ellipse initial={false} animate={{ cx: CX, cy: BASE - shape.h * 0.42, rx: shape.w * 0.32, ry: shape.h * 0.46 + shape.rad * 0.2 }} transition={t} fill={`url(#${ids}-body)`} />
          {PUFFS.map((p, i) => {
            const q = puffAt(p, shape)
            return <motion.circle key={`b${i}`} initial={false} animate={{ cx: q.cx - q.r * 0.07, cy: q.cy - q.r * 0.1, r: q.r * 0.93 }} transition={t} fill={`url(#${ids}-body)`} />
          })}
          {/* pencil lines under some lobes: the cauliflower texture */}
          {PUFFS.map((p, i) => {
            if (i % 2 === 0 || p.v < 0.2) return null
            const q = puffAt(p, shape)
            const d = `M${f1(q.cx - q.r * 0.75)} ${f1(q.cy + q.r * 0.1)} A${f1(q.r)} ${f1(q.r)} 0 0 0 ${f1(q.cx + q.r * 0.55)} ${f1(q.cy + q.r * 0.5)}`
            return <motion.path key={`l${i}`} initial={false} animate={{ d }} transition={t} fill="none" stroke={cb ? '#5d6c7e' : '#8295aa'} strokeWidth="1.3" strokeLinecap="round" opacity={Math.min(0.55, shape.rad / 55)} />
          })}
        </motion.g>
        <motion.ellipse cx={CX} cy={BASE} initial={false} animate={{ rx: shape.w / 2, opacity: cb ? 0.45 : 0.2 }} ry="5" fill="#53627a" transition={t} />

        {cb && <Bolt x={CX + 54} y={BASE + 6} scale={0.9} />}

        <rect y={SEA} width={W} height={H - SEA} fill={`url(#${ids}-sea)`} />
        {/* the gust front: a fast-approaching line of dark, ruffled water */}
        <motion.rect y={SEA} height={H - SEA} width={W} fill={`url(#${ids}-gust)`} initial={false} animate={{ x: cb ? 210 : W, opacity: cb ? 0.6 : 0 }} transition={t} />
        <g opacity=".5" stroke="#cfe6f3" strokeWidth="1.2" strokeLinecap="round">
          <path d="M40 352 h22 M110 372 h18 M230 356 h24 M330 380 h20 M470 360 h22 M560 384 h18" />
        </g>
        <motion.g initial={false} animate={{ opacity: cb ? 1 : 0 }} transition={t} stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round">
          <path d="M290 346 l10 -3 M340 366 l12 -3 M400 350 l10 -3 M452 374 l12 -3 M520 352 l10 -3 M590 370 l12 -3" />
        </motion.g>
        <Sloop down={cb} t={t} />

        <text x="16" y="28" className="ca-life-time">
          {step.time}
        </text>
      </svg>
      <div className="ca-life-controls">
        <div className="chips" role="group" aria-label="Time of day">
          {[0, 1, 2].map(i => (
            <button
              key={i}
              type="button"
              className={`chip${stage === i ? ' on' : ''}`}
              aria-pressed={stage === i}
              onClick={() => {
                setPlaying(false)
                setStage(i)
              }}
            >
              {(storm ? LIFE_CYCLE : FAIR_DAY)[i].time}
            </button>
          ))}
        </div>
        <button type="button" className="btn" onClick={play}>
          {playing ? 'Pause' : stage >= 2 ? 'Play the day again' : 'Play the day'}
        </button>
      </div>
      <div className={`ws-readout ${tone}`} aria-live="polite">
        <p className="ws-cat">
          {step.time}: {name}
        </p>
        <p>{step.caption}</p>
      </div>
    </div>
  )
}
