import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented, Steps } from '../ui'
import { TopBoat, WindArrow } from '../../visuals/TopBoat'
import { WHO, cobSteps, gradeCall, range, relBearing, simulate, type CobStep, type Method, type Sample } from '../../visuals/cobManoeuvre'
import { fit } from '../../visuals/tackGybe'
import { norm, pointOfSail } from '../../visuals/sailing'
import '../../tackGybe.css'
import '../../cob.css'
import { useFocusRescue } from '../../lib/useFocusRescue'
import { StepDots } from '../StepDots'

const W = 420
const H = 330
/** milliseconds of animation per simulated second */
const MS_PER_S = 38
const PAUSE_MS = 1800

const METHODS: { value: Method; label: string }[] = [
  { value: 'triangle', label: 'Triangle (under sail)' },
  { value: 'power', label: 'Using the engine' },
]

function where(p: Sample) {
  const b = relBearing(p)
  const a = Math.abs(b)
  const side = b > 0 ? 'starboard' : 'port'
  const zone = a < 25 ? 'ahead' : a < 70 ? `on the ${side} bow` : a < 110 ? `abeam to ${side}` : a < 155 ? `on the ${side} quarter` : 'astern'
  return `${Math.round(range(p))} m ${zone}`
}

/** Animate a sample index towards `target`, at MS_PER_S of real time per simulated second. */
function useIndex(target: number, reduce: boolean, dt: number) {
  const [idx, setIdx] = useState(target)
  const cur = useRef(target)
  useEffect(() => {
    if (reduce || Math.abs(target - cur.current) > 2000) {
      cur.current = target
      setIdx(target)
      return
    }
    let raf = 0
    let prev = performance.now()
    const tick = (now: number) => {
      const steps = ((now - prev) / MS_PER_S / dt) | 0
      if (steps > 0) {
        prev = now
        const d = target - cur.current
        cur.current += Math.sign(d) * Math.min(Math.abs(d), steps * (d < 0 ? 6 : 1))
        setIdx(cur.current)
      }
      if (cur.current !== target) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, reduce, dt])
  return idx
}

/**
 * Crew overboard, step by step (#259): the Section VIII deck's triangle method under sail and its engine
 * approach, sailed by the simulation in `cobManoeuvre.ts`, with the person drifting, the spotter's arm, the calls,
 * and a “what's your next call?” drill.
 */
/** Step dots that land on top of an earlier one (the last two steps finish at the same spot) step aside, so each number shows. */
export function spreadMarks(pts: { x: number; y: number }[], gap = 16): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  for (const p of pts) {
    const q = { ...p }
    for (let n = 0; n < 8 && out.some(o => Math.hypot(o.x - q.x, o.y - q.y) < gap); n++) q.x += gap
    out.push(q)
  }
  return out
}

export function COBManoeuvre() {
  const reduce = !!useReducedMotion()
  const [method, setMethod] = useState<Method>('triangle')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [drill, setDrill] = useState(false)
  const [typed, setTyped] = useState('')
  const [verdict, setVerdict] = useState<null | 'ok' | 'no' | 'shown'>(null)
  const inputId = useId()
  const root = useRef<HTMLDivElement>(null)
  useFocusRescue(root, '.tg-controls .btn-text, .tg-controls .btn')
  const sim = useMemo(() => simulate(method), [method])
  const dt = sim.samples[1].t - sim.samples[0].t
  const idx = useIndex(sim.ends[step], reduce, dt)
  const p = sim.samples[Math.min(idx, sim.samples.length - 1)]
  const s = sim.steps[step]
  const last = step === sim.steps.length - 1
  const next = sim.steps[step + 1]
  const ask = drill && next ? (next.calls.find(c => c.accept) ?? null) : null
  const arrived = idx === sim.ends[step]

  const place = useMemo(() => fit([...sim.samples, ...sim.samples.map(q => ({ x: q.cx, y: q.cy }))], W, H - 30, 34), [sim])
  const toPath = (qs: { x: number; y: number }[]) => qs.map((q, i) => `${i ? 'L' : 'M'}${place(q).x.toFixed(1)} ${(place(q).y + 30).toFixed(1)}`).join(' ')
  const full = toPath(sim.samples)
  const done = toPath(sim.samples.slice(0, idx + 1))
  const drift = toPath(sim.samples.slice(0, idx + 1).map(q => ({ x: q.cx, y: q.cy })))
  const b = place(p)
  const c = place({ x: p.cx, y: p.cy })
  const by = b.y + 30
  const cy = c.y + 30
  const secured = s.heave === 'secured' && arrived
  // once secured, draw the person against the windward side of the hull
  const side = { x: Math.sin(((p.h + 90) * Math.PI) / 180), y: -Math.cos(((p.h + 90) * Math.PI) / 180) }
  const px = secured ? b.x + side.x * 12 : c.x
  const py = secured ? by + side.y * 12 : cy

  const running = playing && !last && !reduce && !drill
  useEffect(() => {
    if (!running || !arrived) return
    const t = window.setTimeout(() => setStep(x => x + 1), PAUSE_MS)
    return () => window.clearTimeout(t)
  }, [running, arrived, step])

  const go = (k: number) => {
    setStep(Math.max(0, Math.min(sim.steps.length - 1, k)))
    setTyped('')
    setVerdict(null)
  }
  const pick = (m: Method) => {
    setMethod(m)
    setStep(0)
    setPlaying(false)
    setTyped('')
    setVerdict(null)
  }
  const check = (e: FormEvent) => {
    e.preventDefault()
    if (!ask) return
    if (gradeCall(ask, typed)) {
      setVerdict('ok')
      setStep(x => x + 1)
      setTyped('')
    } else setVerdict('no')
  }
  const show = () => {
    setVerdict('shown')
    setStep(x => x + 1)
    setTyped('')
  }

  const sails = s.sails === 'down' ? null : s.sails === 'luffing' ? { angle: 0, side: 1, luffing: true } : undefined
  const pos = method === 'triangle' || s.sails !== 'down' ? pointOfSail(norm(p.h)) : 'Under power'
  const engine = method === 'power' ? (s.engine ? { off: 'Engine off', ahead: 'Engine ahead', neutral: 'Engine in neutral' }[s.engine] : 'Engine not started') : null
  const asked = sim.steps[step].calls.find(c => c.accept)

  return (
    <div ref={root} className="widget cobm">
      <div className="tg-top">
        <Segmented label="Method" value={method} onChange={pick} options={METHODS} />
        <button
          type="button"
          className={`chip${drill ? ' on' : ''}`}
          aria-pressed={drill}
          onClick={() => {
            setDrill(d => !d)
            setPlaying(false)
          }}
        >
          Drill: what’s your next call?
        </button>
      </div>

      <div className="cobm-stage">
        <svg viewBox={`0 0 ${W} ${H}`} className="cobm-svg" role="img" aria-label={`${s.title}. Boat heading ${Math.round(norm(p.h))} degrees with the wind from the top, ${p.v.toFixed(1)} knots; the person in the water is ${where(p)}.`}>
          <rect width={W} height={H} rx="14" className="cobm-water" />
          <WindArrow x={20} y={10} len={38} />
          <path d={full} className="cobm-plan" />
          <path d={done} className="cobm-done" />
          <path d={drift} className="cobm-drift" />
          {spreadMarks(sim.ends.map(e => place(sim.samples[e]))).map((q, i) => {
            return (
              // the numbers only key the dots to the step list below, so on phones they may stay small enough to fit their dots (#286)
              <g key={i} className={`cobm-mark${i === step ? ' on' : i < step ? ' past' : ''}`} transform={`translate(${q.x} ${q.y + 30})`} data-label-floor="9">
                <circle r="7.5" />
                <text dy="3.3" textAnchor="middle">
                  {i + 1}
                </text>
              </g>
            )
          })}
          {/* the spotter's arm, from the cockpit to the person */}
          {!secured && <line x1={b.x} y1={by} x2={px} y2={py} className="cobm-arm" />}
          {s.heave === 'thrown' && arrived && <path d={`M${b.x} ${by} Q${(b.x + px) / 2} ${Math.min(by, py) - 18} ${px - 6} ${py - 4}`} className="cobm-heave" />}
          {s.heave === 'secured' && arrived && <line x1={b.x} y1={by} x2={px} y2={py} className="cobm-heave" />}
          <g transform={`translate(${px} ${py})`}>
            {step >= 1 && !secured && <circle cx="-9" cy="6" r="4.5" className="cobm-buoy" />}
            <circle r="11" className={reduce ? 'cobm-ring' : 'cobm-ring pulse'} />
            <circle r="4.5" className="cobm-cob" />
          </g>
          <text x={px + 9} y={py - 9} className="cobm-label">
            COB
          </text>
          <g transform={`translate(${b.x} ${by})`}>
            <TopBoat heading={norm(p.h)} scale={0.5} showSails={sails !== null} sailOverride={sails ?? undefined} />
          </g>
          <g className="cobm-readout" transform={`translate(${W - 12} 22)`}>
            <text textAnchor="end">{p.v.toFixed(1)} kn</text>
            <text textAnchor="end" y="18" className={p.v < 1 ? 'ok' : undefined}>
              {p.v < 1 ? 'under 1 knot' : pos}
            </text>
          </g>
          <text x={W - 12} y={H - 10} textAnchor="end" className="cobm-note">
            Boat not to scale
          </text>
        </svg>

        <div className="cobm-side">
          <div className="tg-calls cobm-calls" aria-hidden="true">
            <AnimatePresence mode="popLayout">
              {s.calls.map((call, i) => (
                  <motion.p key={`${method}-${step}-${i}`} className={`tg-call cobm-${call.who}`} initial={reduce ? false : { opacity: 0, y: 10, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.2 } }} transition={{ delay: reduce ? 0 : 0.2 + i * 0.6, type: 'spring', stiffness: 260, damping: 20 }}>
                    <span className="tg-who">{WHO[call.who]}</span> “{call.text}”
                  </motion.p>
              ))}
            </AnimatePresence>
          </div>
          <dl className="cobm-facts">
            <div>
              <dt>Person</dt>
              <dd>{secured ? 'alongside, secured' : where(p)}</dd>
            </div>
            <div>
              <dt>Boat</dt>
              <dd>
                {pos}
                {engine && `, ${engine.toLowerCase()}`}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <StepDots label="Steps" current={step} onPick={go} items={sim.steps.map((x, i) => ({ key: x.id, n: i + 1, label: `Step ${i + 1}: ${x.title}`, disabled: drill && i > step }))} />

      <div className="tg-caption" aria-live="polite">
        <p className="tg-step">
          Step {step + 1} of {sim.steps.length} · {s.title}
        </p>
        {s.calls.length > 0 && <p className="sr-only">Calls: {s.calls.map(x => `${WHO[x.who]}: “${x.text}”`).join('; ')}</p>}
        <dl className="tg-roles cobm-roles">
          <div>
            <dt>Helm</dt>
            <dd>{s.helm}</dd>
          </div>
          <div>
            <dt>Spotter</dt>
            <dd>{s.spotter}</dd>
          </div>
          <div>
            <dt>Crew</dt>
            <dd>{s.crew}</dd>
          </div>
        </dl>
        {verdict === 'ok' && asked && <p className="ok-text">Correct: “{asked.text}”</p>}
        {verdict === 'shown' && asked && <p className="tg-shown">The call was “{asked.text}”.</p>}
      </div>

      {ask ? (
        <form className="tg-drill" onSubmit={check}>
          <label htmlFor={inputId}>{ask.who === 'helm' ? 'What does the helm call next?' : ask.who === 'spotter' ? 'What does the spotter shout?' : 'What does the crew call next?'}</label>
          <div className="tg-drill-row">
            <input id={inputId} className="tg-input" value={typed} autoComplete="off" spellCheck={false} onChange={e => setTyped(e.target.value)} aria-invalid={verdict === 'no' || undefined} />
            <button type="submit" className="btn" disabled={!typed.trim()}>
              Check
            </button>
            <button type="button" className="btn-ghost" onClick={show}>
              Show me
            </button>
          </div>
          {verdict === 'no' && <p className="warn-text">Not quite. Try again, or tap Show me.</p>}
        </form>
      ) : drill && !last ? (
        <p className="widget-note">No call to make here: tap Next.</p>
      ) : null}

      <div className="tg-controls">
        <button type="button" className="btn-ghost" onClick={() => go(step - 1)} disabled={step === 0}>
          Back
        </button>
        {!reduce && (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              if (last) go(0)
              setPlaying(!running)
            }}
            disabled={drill}
          >
            {running ? 'Pause' : last ? 'Replay' : 'Play'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => go(step + 1)} disabled={last || !!ask}>
          Next
        </button>
        {last && (
          <button type="button" className="btn-text" onClick={() => go(0)}>
            Start again
          </button>
        )}
      </div>
      <p className="widget-note">
        Simulated: the person drifts downwind at about a third of a knot, so the boat aims for where they will be. The dashed line from the boat is the spotter’s arm. Wind from the top.
      </p>
    </div>
  )
}

/** The written steps, from the same table as the animation. */
export function COBStepsList({ method }: { method: Method }) {
  return (
    <Steps
      items={cobSteps(method).map((s: CobStep) => (
        <div key={s.id} className="tg-proc">
          <p className="tg-proc-title">
            {s.title}
            {s.calls.length > 0 && <span className="tg-proc-calls"> {s.calls.map(c => `${WHO[c.who]}: “${c.text}”`).join(' · ')}</span>}
          </p>
          <p>
            <strong>Helm.</strong> {s.helm} <strong>Crew.</strong> {s.crew}
          </p>
        </div>
      ))}
    />
  )
}
