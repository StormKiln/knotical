import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Segmented } from '../ui'
import { Meter } from './HeelHelm'
import { windCategory } from './Safety'
import { heelTone } from '../../visuals/HeelScene'
import { SquallScene } from '../../visuals/SquallScene'
import { CHOICES, GUST_FRONT, KNOCKDOWN, SQUALL_STAGES, squallMoment, warningUsed, type SquallChoice } from '../../visuals/squall'
import { EXCESSIVE_HEEL } from '../../visuals/heel'
import { useOnScreen, usePhase, useReducedMotion, useTween } from '../../lib/motion'
import { ariaDisabled } from '../../lib/ariaDisabled'

const STEP_MS = 5200

const lowerFirst = (x: string) => x[0].toLowerCase() + x.slice(1)

const when = (t: number) => (t === 0 ? 'T 0' : t < 0 ? `T−${-t}` : `T+${t}`)

/** The outcome line once the gust front has hit, given what the crew decided and when. */
function outcome(decision: { choice: SquallChoice; at: number } | undefined, gust: number, heel: number): { tone: 'ok' | 'warn' | 'bad'; text: string } {
  const h = Math.round(heel)
  if (!decision || decision.at >= GUST_FRONT || decision.choice === 'sail') {
    const late = decision && decision.at >= GUST_FRONT ? ' Deciding once it hits is too late: nobody can get a sail down in that.' : ''
    return { tone: 'bad', text: `Still under full sail when the ${gust}-knot gust hit: knocked down, heeled ${h}° with the rail and sails in the water.${late}` }
  }
  const used = warningUsed(decision.at)
  if (decision.choice === 'reef')
    return { tone: 'warn', text: `Reefed ${used} minutes ahead, the boat survives the ${gust}-knot gust but is heeled ${h}° and hard to control. In a thunderstorm the course answer is all sail down, not a reef.` }
  return { tone: 'ok', text: `Sails down ${used} minutes before the gust front: on bare poles the boat heels only ${h}° in the ${gust}-knot gust, and you motor on with the crew in PFDs.` }
}

/** The thunderstorm / squall-line approach in six stages, with a sails-down decision and a heel meter (#214). */
export function SquallApproach() {
  const reduce = !!useReducedMotion()
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [decision, setDecision] = useState<{ choice: SquallChoice; at: number } | undefined>()
  const m = squallMoment(step, decision)
  const s = m.stage
  const heel = useTween(m.heel, reduce, { stiffness: 55, damping: 10 })
  const [onScreenRef, onScreen] = useOnScreen<HTMLDivElement>()
  const phase = usePhase(!reduce && onScreen)
  const last = step === SQUALL_STAGES.length - 1
  const cat = windCategory(s.gust)

  useEffect(() => {
    if (!playing || reduce) return
    const id = setTimeout(() => {
      if (step >= SQUALL_STAGES.length - 1) setPlaying(false)
      else setStep(step + 1)
    }, STEP_MS)
    return () => clearTimeout(id)
  }, [playing, step, reduce])

  const go = (n: number) => {
    setPlaying(false)
    setStep(n)
  }
  const reset = () => {
    setPlaying(false)
    setDecision(undefined)
    setStep(0)
  }
  const out = step >= GUST_FRONT ? outcome(decision, s.gust, m.heel) : undefined
  const rigWord = m.rig === 'down' ? 'sails down' : m.rig === 'reef' ? 'reefed' : 'full sail'
  const label = `${when(s.t)} minutes, ${s.title}. Storm cloud in the west, ${s.visibility} visibility, wind ${s.from === 'variable' ? 'calm and variable' : `from the ${s.from} gusting ${s.gust} knots`}. Your boat, ${rigWord}, heeled ${Math.round(m.heel)} degrees${m.knockdown ? ': knocked down' : ''}.`

  return (
    <div className="widget squall" ref={onScreenRef}>
      <div className="sq-timeline">
        <Segmented
          label="Minutes before and after the gust front"
          value={s.id}
          onChange={id => go(SQUALL_STAGES.findIndex(x => x.id === id))}
          options={SQUALL_STAGES.map(x => ({ value: x.id, label: when(x.t) }))}
        />
      </div>
      <div className="sq-stage">
        <SquallScene step={step} rig={m.rig} heel={heel} phase={phase} still={reduce} label={label} />
      </div>
      <div className="hh-meters sq-meters">
        <Meter label="Wind (gusts)" value={s.gust} unit="kn" max={45} warn={34} tone={cat.tone === 'bad' ? '#d2232a' : cat.tone === 'warn' ? '#c77700' : '#1f8a4c'} note={s.gust >= 34 ? 'Gale-force gusts' : undefined} />
        <Meter label="Heel" value={m.heel} unit="°" max={50} warn={EXCESSIVE_HEEL} tone={heelTone(m.heel)} note={m.heel >= KNOCKDOWN ? 'Knockdown' : m.heel > EXCESSIVE_HEEL ? 'Excessive' : undefined} />
        <div className="hh-meter">
          <p className="hh-meter-label">Visibility</p>
          <p className="hh-meter-value sq-vis">{s.visibility}</p>
          <p className="hh-meter-note sq-from">Wind {s.from === 'variable' ? 'calm, variable' : `from ${s.from}`}</p>
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} className="cob-bubble sq-bubble" initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.25 }}>
          <p className="cob-n">
            Stage {step + 1} of {SQUALL_STAGES.length} · {when(s.t)} min
          </p>
          <p className="cob-cmd">{s.title}</p>
          <p>
            <strong>You see:</strong> {s.sign}
          </p>
          <p>
            <strong>Do:</strong> {s.action}
          </p>
        </motion.div>
      </AnimatePresence>
      {step < GUST_FRONT ? (
        <div className="sq-decide" role="group" aria-label="What do you do?">
          <p className="sq-q">What do you do now?</p>
          {CHOICES.map(c => (
            <button key={c.id} className={`btn-ghost sq-choice ${c.id}${decision?.choice === c.id ? ' on' : ''}`} aria-pressed={decision?.choice === c.id} onClick={() => setDecision({ choice: c.id, at: step })}>
              {c.label}
            </button>
          ))}
          {decision && (
            <p className="sq-chosen">
              You chose “{lowerFirst(CHOICES.find(c => c.id === decision.choice)!.label)}” at {when(SQUALL_STAGES[decision.at].t)} min{decision.at < GUST_FRONT ? `, ${warningUsed(decision.at)} minutes before the gust front` : ''}. Step on to see what happens.
            </p>
          )}
        </div>
      ) : (
        out && (
          <div className={`ws-readout ${out.tone}`}>
            <p>{out.text}</p>
          </div>
        )
      )}
      <div className="cob-nav sq-nav">
        <button className="btn-ghost" {...ariaDisabled(step === 0, () => go(step - 1))}>
          Back
        </button>
        {!reduce && !last && (
          <button className="btn-ghost" aria-pressed={playing} onClick={() => setPlaying(p => !p)}>
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
        {last ? (
          <button className="btn" onClick={reset}>
            Start over
          </button>
        ) : (
          <button className="btn" onClick={() => go(step + 1)}>
            Next
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {s.title}. {s.sign} {s.action} {out?.text ?? ''}
      </p>
      <p className="widget-note">Course slides: an approaching thunderstorm gives about 15 to 30 minutes of warning; a squall line’s dark water, only minutes. Wind and heel numbers are illustrative. Environment Canada issues a squall warning for gusts of 34 knots or more with thunderstorms.</p>
    </div>
  )
}

export default SquallApproach
