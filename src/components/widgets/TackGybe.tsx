import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Segmented, Steps } from '../ui'
import { WindArrow, TopBoat } from '../../visuals/TopBoat'
import { TackGybeBoat } from '../../visuals/TackGybeBoat'
import { FRAMES, SPEAKER, TARGET, fit, track, type Frame, type Mode } from '../../visuals/tackGybe'
import { norm } from '../../visuals/sailing'
import { usePhase, useTween } from '../../lib/motion'
import { gradeText } from '../../quiz/grade'
import '../../tackGybe.css'

const PLAY_MS = 3000
const TRACK_W = 260
const TRACK_H = 300

/** The ground track of the whole manoeuvre, with numbered positions and the current one drawn as a boat. */
function TrackView({ mode, step, frames }: { mode: Mode; step: number; frames: Frame[] }) {
  const reduce = !!useReducedMotion()
  const { at, line } = useMemo(() => {
    const t = track(frames)
    const place = fit(t.line, TRACK_W, TRACK_H - 40, 30)
    return { at: t.at.map(place), line: t.line.map(place) }
  }, [frames])
  const f = frames[step]
  const p = at[step]
  const d = line.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${(q.y + 34).toFixed(1)}`).join(' ')
  const done = line.slice(0, step * 10 + 1)
  const dDone = done.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${(q.y + 34).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${TRACK_W} ${TRACK_H}`} className="tg-track" aria-hidden="true">
      <rect width={TRACK_W} height={TRACK_H} rx="14" className="tg-water" />
      <WindArrow x={22} y={10} len={34} />
      <text x={TRACK_W - 12} y={22} textAnchor="end" className="tg-track-title">
        Track: {mode === 'tack' ? 'tacking' : 'gybing'}
      </text>
      <path d={d} className="tg-path" />
      <path d={dDone} className="tg-path done" />
      {at.map((q, i) => (
        <g key={i} className={`tg-mark${i === step ? ' on' : ''}${i < step ? ' past' : ''}`} transform={`translate(${q.x} ${q.y + 34})`}>
          <circle r="8.5" />
          <text dy="3.6" textAnchor="middle">
            {i + 1}
          </text>
        </g>
      ))}
      <motion.g initial={false} animate={{ x: p.x, y: p.y + 34 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 60, damping: 14 }}>
        <g>
          <TopBoat heading={norm(f.heading)} scale={0.62} sailOverride={{ angle: Math.abs(f.boom), side: f.boom === 0 ? 1 : Math.sign(f.boom), luffing: f.luff }} />
        </g>
      </motion.g>
    </svg>
  )
}

/** Step-through tack and gybe: the deck's procedure, frame by frame, with who does what and who says what. */
export function TackGybe({ initial = 'tack' }: { initial?: Mode }) {
  const reduce = !!useReducedMotion()
  const [mode, setMode] = useState<Mode>(initial)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [drill, setDrill] = useState(false)
  const [typed, setTyped] = useState('')
  const [verdict, setVerdict] = useState<null | 'ok' | 'no' | 'shown'>(null)
  const inputId = useId()
  const frames = FRAMES[mode]
  const f = frames[step]
  const last = step === frames.length - 1
  const next = frames[step + 1]
  const ask = drill && next && next.calls[0] ? next.calls[0] : null

  const heading = useTween(f.heading, reduce, { stiffness: 38, damping: 12 })
  const tiller = useTween(f.tiller, reduce, { stiffness: 90, damping: 14 })
  const boom = useTween(f.boom, reduce, { stiffness: mode === 'gybe' && f.id === 'stern' ? 160 : 55, damping: 13 })
  const jib = useTween(f.jib, reduce, { stiffness: 50, damping: 12 })
  const phase = usePhase(!reduce && !!f.luff)
  const flog = f.luff ? Math.sin(phase * 17) : 0

  const running = playing && !last && !reduce
  useEffect(() => {
    if (!running) return
    const t = window.setTimeout(() => setStep(s => s + 1), PLAY_MS)
    return () => window.clearTimeout(t)
  }, [running, step])

  const go = (s: number) => {
    setStep(Math.max(0, Math.min(frames.length - 1, s)))
    setTyped('')
    setVerdict(null)
  }
  const pickMode = (m: Mode) => {
    setMode(m)
    setStep(0)
    setPlaying(false)
    setTyped('')
    setVerdict(null)
  }
  const check = (e: FormEvent) => {
    e.preventDefault()
    if (!ask) return
    if (gradeText(ask.accept ?? [ask.text], typed)) {
      setVerdict('ok')
      setStep(s => s + 1)
      setTyped('')
    } else setVerdict('no')
  }
  const show = () => {
    setVerdict('shown')
    setStep(s => s + 1)
    setTyped('')
  }

  const target = TARGET[mode]
  const showTarget = step >= 1
  const tx = Math.sin((target.heading * Math.PI) / 180)
  const ty = -Math.cos((target.heading * Math.PI) / 180)
  const speaking = f.calls.map(c => c.who)
  const boomAlert = !!f.safety
  const tillerAlert = f.id === 'helmsalee' || f.id === 'gybeho'

  return (
    <div className="widget tg">
      <div className="tg-top">
        <Segmented
          label="Manoeuvre"
          value={mode}
          onChange={pickMode}
          options={[
            { value: 'tack', label: 'Tack' },
            { value: 'gybe', label: 'Gybe' },
          ]}
        />
        <button type="button" className={`chip${drill ? ' on' : ''}`} aria-pressed={drill} onClick={() => { setDrill(d => !d); setPlaying(false) }}>
          Drill: call the next command
        </button>
      </div>

      <div className="tg-stage">
        <figure className="tg-close">
          <svg viewBox="-160 -160 320 320" className="tg-svg2" role="img" aria-label={`${f.title}. Heading ${Math.round(norm(f.heading))} degrees with the wind from the top. ${f.helm} ${f.crew}`}>
            <defs>
              <pattern id="tg-ripple" width="46" height="26" patternUnits="userSpaceOnUse">
                <path d="M2 14 q9 -6 18 0 t18 0" fill="none" stroke="#a9cfe6" strokeWidth="1.4" strokeLinecap="round" />
              </pattern>
            </defs>
            <rect x="-160" y="-160" width="320" height="320" rx="16" className="tg-water" />
            <rect x="-160" y="-160" width="320" height="346" fill="url(#tg-ripple)" className="tg-ripples" />
            <WindArrow x={-138} y={-152} len={40} />
            <AnimatePresence>
              {showTarget && (
                <motion.g key={mode} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="tg-target">
                  <line x1={tx * 40} y1={ty * 40} x2={tx * 138} y2={ty * 138} />
                  <g transform={`translate(${tx * 140} ${ty * 140})`}>
                    <circle r="6" />
                    <path d="M0 -6 V-24 L13 -19 L0 -14" />
                  </g>
                  <text x={-148} y={150} className="tg-target-key">
                    ⚑ Target: {target.turn[0]}–{target.turn[1]}° off, on the {target.where}
                  </text>
                </motion.g>
              )}
            </AnimatePresence>
            <TackGybeBoat heading={heading} tiller={tiller} boom={boom} jib={jib} flog={flog} luff={!!f.luff} winch={f.winch} crewSide={f.crewSide} jibAt={f.jibAt} speaking={speaking} boomAlert={boomAlert} tillerAlert={tillerAlert} />
          </svg>
          <div className="tg-calls" aria-hidden="true">
            <AnimatePresence mode="popLayout">
              {f.calls.map((c, i) => (
                <motion.p
                  key={`${mode}-${step}-${i}`}
                  className={`tg-call tg-${c.who}`}
                  initial={reduce ? false : { opacity: 0, y: 10, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: reduce ? 0 : 0.25 + i * 0.7, type: 'spring', stiffness: 260, damping: 20 }}
                >
                  <span className="tg-who">{SPEAKER[c.who]}</span> “{c.text}”{c.alt && <span className="tg-alt"> or “{c.alt}”</span>}
                </motion.p>
              ))}
            </AnimatePresence>
          </div>
        </figure>
        <TrackView mode={mode} step={step} frames={frames} />
      </div>

      <ol className="tg-dots" aria-label="Steps">
        {frames.map((x, i) => (
          <li key={x.id}>
            <button type="button" className={i === step ? 'on' : i < step ? 'past' : undefined} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${x.title}`} onClick={() => go(i)}>
              {i + 1}
            </button>
          </li>
        ))}
      </ol>

      <div className={`tg-caption${f.safety ? ' safety' : ''}`} aria-live="polite">
        <p className="tg-step">
          Step {step + 1} of {frames.length} · {f.title}
        </p>
        {f.calls.length > 0 && (
          <p className="sr-only">
            Calls: {f.calls.map(c => `${SPEAKER[c.who]}: “${c.text}”${c.alt ? ` or “${c.alt}”` : ''}`).join('; ')}
          </p>
        )}
        <dl className="tg-roles">
          <div>
            <dt>Helm</dt>
            <dd>{f.helm}</dd>
          </div>
          <div>
            <dt>Crew</dt>
            <dd>{f.crew}</dd>
          </div>
        </dl>
        {f.safety && <p className="tg-safety">Safety: {f.safety}</p>}
        {verdict === 'ok' && f.calls[0] && <p className="ok-text">Correct: “{f.calls[0].text}”</p>}
        {verdict === 'shown' && f.calls[0] && <p className="tg-shown">The call was “{f.calls[0].text}”{f.calls[0].alt ? ` (or “${f.calls[0].alt}”)` : ''}.</p>}
      </div>

      {ask ? (
        <form className="tg-drill" onSubmit={check}>
          <label htmlFor={inputId}>{ask.who === 'helm' ? 'What does the helm call next?' : 'What does the crew answer?'}</label>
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

      <ul className="tg-key" aria-hidden="true">
        <li>
          <i className="tg-k-person helm">H</i> Helm
        </li>
        <li>
          <i className="tg-k-person jib">J</i> Jib trimmer
        </li>
        <li>
          <i className="tg-k-person main">M</i> Main trimmer
        </li>
        <li>
          <i className="tg-k-line loaded" /> Loaded sheet
        </li>
        <li>
          <i className="tg-k-line lazy" /> Lazy sheet
        </li>
        <li>
          <i className="tg-k-wrap" /> Winch: rings = wraps
        </li>
      </ul>
    </div>
  )
}

/** The written procedure for the lesson, from the same step table as the animation. */
export function ManoeuvreSteps({ mode }: { mode: Mode }) {
  return (
    <Steps
      items={FRAMES[mode].slice(1).map(f => (
        <div key={f.id} className="tg-proc">
          <p className="tg-proc-title">
            {f.title}
            {f.calls.length > 0 && <span className="tg-proc-calls"> {f.calls.map(c => `${SPEAKER[c.who]}: “${c.text}”`).join(' · ')}</span>}
          </p>
          <p>
            <strong>Helm.</strong> {f.helm}
          </p>
          <p>
            <strong>Crew.</strong> {f.crew}
          </p>
          {f.safety && <p className="tg-safety">Safety: {f.safety}</p>}
        </div>
      ))}
    />
  )
}
