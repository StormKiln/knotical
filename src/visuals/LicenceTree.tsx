import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { Segmented } from '../components/ui'
import { VERDICT_TEXT, TYPE_LABEL, HP_LIMIT, KW_LIMIT, SAIL_LENGTH_LIMIT, type BoatType, type PowerUnit } from './licence'
import { NO_ANSWERS, clearFrom, describe, isAnswered, nextStep, parseNumber, resultFor, stepsFor, type Answers, type StepId } from './licenceSteps'
import '../licenceTree.css'

/**
 * “Licence or registration?” as a stepped decision tree (#421). Answer up to six questions (the date one only when
 * it matters) and it lands on what is required, with the lesson's citation. The thresholds and the verdict come from
 * licence.ts through licenceSteps.ts; nothing here knows a number of its own.
 */

const TYPES: BoatType[] = ['sail', 'power', 'tender', 'paddle']

const QUESTION: Record<StepId, string> = {
  type: 'What kind of boat is it?',
  length: 'How long is it?',
  power: 'How much engine power does it have, all engines together?',
  registered: 'Is it in the Canadian Register of Vessels?',
  when: 'Which day are you asking about?',
  size: 'Is it 15 gross tons or more?',
}

const HELP: Partial<Record<StepId, string>> = {
  length: `Hull length in metres. The sailboat rule cuts in over ${SAIL_LENGTH_LIMIT} m.`,
  power: `Enter 0 for no engine. The licence line is ${HP_LIMIT} hp (${KW_LIMIT} kW) or more in total.`,
  size: 'The 2014 course deck draws its line at 15 gross tons, so this only changes the course answer.',
}

export function LicenceTree() {
  const reduce = useReducedMotion() ?? false
  const [a, setA] = useState<Answers>(NO_ANSWERS)
  const [lengthText, setLengthText] = useState('')
  const [powerText, setPowerText] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const lengthId = useId()
  const powerId = useId()

  const step = nextStep(a)
  const result = resultFor(a)
  const answered = stepsFor(a).filter(s => isAnswered(a, s))

  // move focus to the new question (or the answer) after the first interaction, so a keyboard user lands on it
  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [step])

  const go = (o: Partial<Answers>) => {
    moved.current = true
    setA(prev => ({ ...prev, ...o }))
  }
  const back = (to: StepId) => {
    moved.current = true
    if (to === 'length' && a.length !== undefined) setLengthText(String(a.length))
    if (to === 'power' && a.power !== undefined) setPowerText(String(a.power))
    setA(prev => clearFrom(prev, to))
  }
  const restart = () => {
    moved.current = true
    setA(NO_ANSWERS)
    setLengthText('')
    setPowerText('')
  }
  const setUnit = (unit: PowerUnit) => {
    // the units say what the typed figure is in; converting it would move 9.9 hp across the 7.5 kW line
    setA(prev => ({ ...prev, unit }))
  }

  const lengthN = parseNumber(lengthText)
  const powerN = parseNumber(powerText)
  const lengthOk = lengthN !== null && lengthN > 0
  const last = answered[answered.length - 1]

  const question = step && (
    <>
      <h3 ref={heading} tabIndex={-1} className="lt-q plain-h">
        <span className="lt-n">Question {answered.length + 1}</span> {QUESTION[step]}
      </h3>
      {HELP[step] && <p className="hint lt-help">{HELP[step]}</p>}
      {step === 'type' && (
        <div className="lt-choices" role="group" aria-label={QUESTION.type}>
          {TYPES.map(t => (
            <button key={t} type="button" className="chip lt-choice" aria-pressed={a.type === t} onClick={() => go({ type: t })}>
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
      )}
      {step === 'length' && (
        <form
          className="lt-num"
          onSubmit={e => {
            e.preventDefault()
            if (lengthOk) go({ length: lengthN })
          }}
        >
          <label htmlFor={lengthId} className="opt-label">
            Length (m)
          </label>
          <input id={lengthId} type="text" inputMode="decimal" autoComplete="off" value={lengthText} onChange={e => setLengthText(e.target.value)} aria-invalid={lengthText !== '' && !lengthOk} />
          <button type="submit" className="btn" disabled={!lengthOk}>
            Next
          </button>
        </form>
      )}
      {step === 'power' && (
        <form
          className="lt-num"
          onSubmit={e => {
            e.preventDefault()
            if (powerN !== null) go({ power: powerN })
          }}
        >
          <label htmlFor={powerId} className="opt-label">
            Engine power ({a.unit})
          </label>
          <input id={powerId} type="text" inputMode="decimal" autoComplete="off" value={powerText} onChange={e => setPowerText(e.target.value)} aria-invalid={powerText !== '' && powerN === null} />
          <Segmented
            label="Power units"
            value={a.unit}
            options={[
              { value: 'hp', label: 'hp' },
              { value: 'kW', label: 'kW' },
            ]}
            onChange={setUnit}
          />
          <button type="submit" className="btn" disabled={powerN === null}>
            Next
          </button>
        </form>
      )}
      {step === 'registered' && (
        <div className="lt-choices" role="group" aria-label={QUESTION.registered}>
          <button type="button" className="chip lt-choice" aria-pressed={a.registered === true} onClick={() => go({ registered: true })}>
            Yes, it is registered
          </button>
          <button type="button" className="chip lt-choice" aria-pressed={a.registered === false} onClick={() => go({ registered: false })}>
            No
          </button>
        </div>
      )}
      {step === 'when' && (
        <div className="lt-choices" role="group" aria-label={QUESTION.when}>
          <button type="button" className="chip lt-choice" aria-pressed={a.from2027 === false} onClick={() => go({ from2027: false })}>
            Before 31 December 2027
          </button>
          <button type="button" className="chip lt-choice" aria-pressed={a.from2027 === true} onClick={() => go({ from2027: true })}>
            From 31 December 2027
          </button>
        </div>
      )}
      {step === 'size' && (
        <div className="lt-choices" role="group" aria-label={QUESTION.size}>
          <button type="button" className="chip lt-choice" aria-pressed={a.big === false} onClick={() => go({ big: false })}>
            Under 15 gross tons
          </button>
          <button type="button" className="chip lt-choice" aria-pressed={a.big === true} onClick={() => go({ big: true })}>
            15 gross tons or more
          </button>
        </div>
      )}
    </>
  )

  return (
    <div className="widget lt">
      <p className="opt-label">Which paper does your boat need?</p>
      {/* focus moves to each new question or verdict heading, which announces it; a live region here would read it twice */}
      <div>
        <motion.div key={step ?? 'result'} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          {question}
          {result && (
            <div className={`lt-result lt-${result.verdict}`}>
              <p className="lt-tag">Current law</p>
              <h3 ref={heading} tabIndex={-1} className="lt-verdict plain-h">
                {VERDICT_TEXT[result.verdict]}
              </h3>
              <p className="lt-rule">{result.rule}</p>
              <p className="lt-cite">
                <span className="lt-tag">Source</span> {result.cite}
              </p>
              <p className="lt-mark">{result.marking}</p>
              <p className="lt-operator">
                <span className="lt-tag">Operator</span> {result.operator}
              </p>
              {result.course && (
                <div className="lt-course">
                  <p className="lt-tag">Course answer (2014 deck)</p>
                  <p>
                    <strong>{VERDICT_TEXT[result.course.verdict]}.</strong> {result.course.rule}
                  </p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
      {answered.length > 0 && (
        <div className="lt-path">
          <p className="opt-label">Your answers</p>
          <ol className="lt-answers">
            {answered.map(s => (
              <li key={s}>
                <span>{describe(a, s)}</span>
                <button type="button" className="btn-text" onClick={() => back(s)} aria-label={`Change: ${describe(a, s)}`}>
                  Change
                </button>
              </li>
            ))}
          </ol>
          <div className="lt-nav">
            {last && (
              <button type="button" className="btn-ghost btn-sm" onClick={() => back(last)}>
                Back
              </button>
            )}
            <button type="button" className="btn-ghost btn-sm" onClick={restart}>
              Start over
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** The lesson figure, with its sources. */
export function LicenceTreeFigure() {
  return (
    <figure className="figure">
      <LicenceTree />
      <figcaption>
        Answers come from the same rules as the licence helper in the Licensing lesson. The course answer is from your Section IV deck (2014); where it differs from current law, give the course answer on the course
        exam unless your instructor says otherwise.
      </figcaption>
    </figure>
  )
}
