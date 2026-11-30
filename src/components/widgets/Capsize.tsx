import { useId, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { StepDots } from '../StepDots'
import { CAPSIZE_STEPS, EMPTY_PLAN, FLOAT_FIELDS, buildFloatPlan, floatPlanText, type FloatValues } from '../../lib/capsize'
import '../../capsize.css'
import { ariaDisabled } from '../../lib/ariaDisabled'

/* three people, by where they are: in the water, beside the boat, on the hull. All of these are fictional positions. */
const SPOTS = {
  water: [
    { x: 70, y: 150 },
    { x: 350, y: 156 },
    { x: 392, y: 146 },
  ],
  beside: [
    { x: 118, y: 146 },
    { x: 302, y: 150 },
    { x: 332, y: 144 },
  ],
  hull: [
    { x: 160, y: 98 },
    { x: 210, y: 84 },
    { x: 260, y: 98 },
  ],
} as const

/** The capsize steps as a step-through: a picture of the boat and three people, step dots and Back/Next. */
export function CapsizeSteps() {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const s = CAPSIZE_STEPS[i]
  const spots = SPOTS[s.where]
  const t = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 90, damping: 16 }
  return (
    <div className="widget capsize">
      <svg className="capsize-fig" viewBox="0 0 420 200" role="img" aria-label={`Capsized boat, three people. Step ${i + 1} of ${CAPSIZE_STEPS.length}: ${s.title}.`}>
        <rect className="cz-water" x="0" y="120" width="420" height="80" />
        <path className="cz-hull" d="M110 120 Q210 50 310 120 Z" />
        {s.signal && (
          <g className="cz-sig" aria-hidden>
            <path d="M190 62 Q210 44 230 62" />
            <path d="M178 52 Q210 26 242 52" />
          </g>
        )}
        {spots.map((p, k) => (
          <g key={k} aria-hidden>
            {s.pfd && <motion.rect className="cz-pfd" width="18" height="12" rx="4" initial={false} animate={{ x: p.x - 9, y: p.y + 9 }} transition={t} />}
            <motion.circle className="cz-head" r="9" initial={false} animate={{ cx: p.x, cy: p.y }} transition={t} />
            {s.counted && (
              <motion.text className="cz-num" initial={false} animate={{ x: p.x, y: p.y - 14 }} transition={t}>
                {k + 1}
              </motion.text>
            )}
          </g>
        ))}
        <path d="M0 120 Q35 112 70 120 T140 120 T210 120 T280 120 T350 120 T420 120" fill="none" stroke="var(--navy)" strokeWidth="2" opacity="0.5" />
      </svg>
      <p className="cz-caption" aria-live="polite">
        <span className="cz-title">
          Step {i + 1} of {CAPSIZE_STEPS.length}: {s.title}
        </span>
        {s.text}
      </p>
      <StepDots items={CAPSIZE_STEPS.map((c, j) => ({ key: c.id, n: j + 1, label: `Step ${j + 1}: ${c.title}` }))} current={i} onPick={setI} label="Capsize steps" />
      <div className="cz-controls">
        <button type="button" className="btn-ghost" {...ariaDisabled(i === 0, () => setI(i - 1))}>
          Back
        </button>
        <button type="button" className="btn" {...ariaDisabled(i === CAPSIZE_STEPS.length - 1, () => setI(i + 1))}>
          Next
        </button>
      </div>
    </div>
  )
}

/** Fictional example values, so the plan reads as a plan from the start. */
const EXAMPLE: FloatValues = {
  skipper: 'Sam Sample, 555-0100',
  boat: 'Knotty Buoy, licence 000000, sloop, 8 m, white hull',
  people: '4',
  gear: 'VHF, phone, flares',
  route: 'Harbour dock to the island anchorage and back',
  times: 'Out at 10:00, back by 17:00',
  car: 'Blue car and trailer in the marina lot',
  overdue: 'JRCC, if not back by 19:00',
}

/** A form that writes the float plan from what you enter, using the lesson's list of what goes in one. */
export function FloatPlanBuilder() {
  const [v, setV] = useState<FloatValues>(EXAMPLE)
  const hintId = useId()
  const [filedWith, setFiledWith] = useState('the marina office')
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('')
  const plan = buildFloatPlan(v, filedWith)
  /** any edit makes an earlier "Copied." stale */
  const edit = (change: () => void) => {
    change()
    setCopied('')
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(floatPlanText(plan))
      setCopied('yes')
    } catch {
      setCopied('no')
    }
  }
  return (
    <div className="widget float-plan">
      <form className="float-form" onSubmit={e => e.preventDefault()}>
        {FLOAT_FIELDS.map(f => (
          <label key={f.id}>
            {f.label}
            <input value={v[f.id]} placeholder={f.hint} onChange={e => edit(() => setV({ ...v, [f.id]: e.target.value }))} />
          </label>
        ))}
        <label>
          Who you’re leaving it with
          <input value={filedWith} placeholder="a friend, family member or marina office" aria-describedby={hintId} onChange={e => edit(() => setFiledWith(e.target.value))} />
        </label>
        <span className="float-hint" id={hintId}>
          A friend, family member or marina office, not the Coast Guard.
        </span>
        <div className="cz-controls">
          <button type="button" className="btn-ghost" onClick={() => edit(() => { setV(EMPTY_PLAN); setFiledWith('') })}>
            Clear
          </button>
          <button type="button" className="btn-ghost" onClick={() => edit(() => setV(EXAMPLE))}>
            Example
          </button>
        </div>
      </form>
      <div>
        <div className="float-doc">
          <h3 className="plain-h">FLOAT PLAN</h3>
          <dl>
            {plan.lines.map(l => (
              <div key={l.id}>
                <dt>{l.label}</dt>
                <dd className={l.filled ? undefined : 'blank'}>{l.filled ? l.value : `(${l.value})`}</dd>
              </div>
            ))}
          </dl>
          <p className="float-foot">
            Left with: <strong>{plan.filedWith || '(not filled in)'}</strong>. Close the plan when you get back.
          </p>
        </div>
        <p className="widget-note" aria-live="polite">
          {plan.missing.length === 0 ? 'Every item is filled in.' : `Still to fill in: ${plan.missing.length} of ${plan.lines.length} items.`}
          {plan.wrongHolder && ` ${plan.wrongHolder}`}
        </p>
        <div className="cz-controls">
          <button type="button" className="btn-ghost" onClick={copy}>
            Copy as text
          </button>
        </div>
        <p className="widget-note" role="status">
          {copied === 'yes' ? 'Copied.' : copied === 'no' ? 'Couldn’t copy here: select the plan and copy it.' : ''}
        </p>
      </div>
    </div>
  )
}
