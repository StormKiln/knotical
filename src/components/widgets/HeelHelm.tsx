import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Segmented } from '../ui'
import { HeelScene, heelTone } from '../../visuals/HeelScene'
import { EXCESSIVE_HEEL, SAIL_PLANS, STRONG_HELM, bestPlan, heelState, plan, type SailPlanId } from '../../visuals/heel'
import { windCategory } from './Safety'
import { useOnScreen, usePhase, useTween } from '../../lib/motion'
import { LiveReadout } from '../LiveReadout'

const GUST = 7

export function Meter({ label, value, unit, max, warn, tone, note }: { label: string; value: number; unit: string; max: number; warn?: number; tone: string; note?: string }) {
  return (
    <div className="hh-meter">
      <p className="hh-meter-label">{label}</p>
      <p className="hh-meter-value" style={{ color: tone }}>
        {value.toFixed(unit === 'kn' ? 1 : 0)}
        <span>{unit === 'kn' ? ' kn' : unit}</span>
      </p>
      <div className="hh-bar" aria-hidden="true">
        <div style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: tone }} />
        {warn !== undefined && <i style={{ left: `${(warn / max) * 100}%` }} />}
      </div>
      {note && <p className="hh-meter-note">{note}</p>}
    </div>
  )
}

/** Wind-speed slider on a boat seen from astern and above: heel, weather helm, leeway and speed, and what reducing sail does. */
export function HeelHelm() {
  const reduce = !!useReducedMotion()
  const [kn, setKn] = useState(17)
  const [sail, setSail] = useState<SailPlanId>('full')
  const [gust, setGust] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const wind = kn + (gust ? GUST : 0)
  const s = heelState(wind, sail)
  const heel = useTween(s.heel, reduce, { stiffness: 55, damping: 9 })
  const helm = useTween(s.helm, reduce)
  const leeway = useTween(s.leeway, reduce)
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const phase = usePhase(!reduce && onScreen)
  const best = bestPlan(wind)
  const cat = windCategory(kn)
  const both = s.excessiveHeel && s.strongHelm
  const tone = both ? 'bad' : s.excessiveHeel || s.strongHelm || s.heel > 18 ? 'warn' : 'ok'
  const bestIdx = SAIL_PLANS.findIndex(p => p.id === best)
  const curIdx = SAIL_PLANS.findIndex(p => p.id === sail)
  const verdict = both
    ? 'Overpowered: excessive heel and strong weather helm. Both signs say reduce sail now.'
    : s.excessiveHeel
      ? 'Excessive heel: one of the two signs. Time to reduce sail.'
      : s.strongHelm
        ? 'Strong weather helm: one of the two signs. Time to reduce sail.'
        : s.heel > 18
          ? 'Heeling hard and the helm is getting heavy. Think about reducing sail: reef when you first think about it.'
          : wind < 4
            ? 'Barely any wind: the boat sits upright and ghosts along.'
            : 'Balanced: a light touch on the tiller and the boat drives forward.'
  const advice = curIdx < bestIdx ? `Try: ${plan(best).label.toLowerCase()}.` : curIdx > bestIdx && !gust ? `You could carry more sail: ${plan(best).label.toLowerCase()} would be faster.` : ''
  const gustNow = () => {
    clearTimeout(timer.current)
    setGust(true)
    timer.current = setTimeout(() => setGust(false), 2400)
  }
  const label = `Boat close-hauled in ${Math.round(wind)} knots with ${plan(sail).label.toLowerCase()}: heeled ${Math.round(s.heel)} degrees, tiller held ${Math.round(s.helm)} degrees to windward, leeway ${Math.round(s.leeway)} degrees, ${s.speed.toFixed(1)} knots through the water.`
  return (
    <div className="widget heelhelm" ref={onScreenRef}>
      <p className="widget-sub">Close-hauled on starboard tack. Raise the wind, then reduce sail and watch the boat stand up.</p>
      <div className={`hh-stage${gust ? ' gusting' : ''}`}>
        <HeelScene kn={wind} sail={sail} heel={heel} helm={helm} leeway={leeway} phase={phase} label={label} />
        {gust && <p className="hh-gust-tag">Gust +{GUST} kn</p>}
      </div>
      <label className="range">
        <span>
          Wind speed <strong>{kn} knots</strong> · {cat.name}
        </span>
        <input type="range" min={0} max={30} value={kn} onChange={e => setKn(+e.target.value)} aria-label="Wind speed in knots" aria-valuetext={`${kn} knots, ${cat.name}`} />
      </label>
      <div className="hh-controls">
        <Segmented label="Sail plan" value={sail} onChange={setSail} options={SAIL_PLANS.map(p => ({ value: p.id, label: p.label }))} />
        <button type="button" className="btn-ghost btn-sm hh-gust" onClick={gustNow} disabled={gust}>
          Send a gust
        </button>
      </div>
      <div className="hh-meters">
        <Meter label="Heel" value={s.heel} unit="°" max={45} warn={EXCESSIVE_HEEL} tone={heelTone(s.heel)} note={s.excessiveHeel ? 'Excessive' : undefined} />
        <Meter label="Weather helm" value={s.helm} unit="°" max={22} warn={STRONG_HELM} tone={s.strongHelm ? '#d2232a' : s.helm > 7 ? '#c77700' : '#1f8a4c'} note={s.strongHelm ? 'Strong' : undefined} />
        <Meter label="Leeway" value={s.leeway} unit="°" max={14} tone="#b0157a" />
        <Meter label="Speed" value={s.speed} unit="kn" max={6.5} tone="#0f3a5c" />
      </div>
      <LiveReadout className={`ws-readout ${tone}`}>
        <p className="ws-cat">{verdict}</p>
        {advice && <p>{advice}</p>}
        {s.heel > 18 && <p>Heeled this far the boat slides sideways (leeway) and the rudder, dragged across to hold a straight course, acts as a brake.</p>}
        {gust && <p>In a gust, ease the main to spill wind until it passes.</p>}
        {kn >= 15 && <p className="hh-scope">{kn} knots is beyond the Basic Cruising scope of under 15 knots.</p>}
      </LiveReadout>
      <p className="widget-note">An illustrative model of a 6–10 m sloop, not performance figures for a real boat. Note how a reefed boat is often faster than one carrying too much sail. For which sails to set by wind speed, see the Section V course table in <Link to={{ pathname: '/s/weather', search: '?lesson=wind' }}>Wind categories and warnings</Link>.</p>
    </div>
  )
}
