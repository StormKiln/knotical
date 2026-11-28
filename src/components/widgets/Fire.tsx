import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Segmented } from '../ui'
import { BurningItem, ClassBadge, FireTriangle, GAS_COLOR, GasCutaway, RefuelScene } from '../../visuals/Fire'
import type { BoatGas, FireSide } from '../../visuals/spec'
import { BURNING, CLASSES, GASES, REFUEL_STEPS, SIDES, bcCovers, type FireClass } from './fireFacts'

/* ---------- fire triangle ---------- */

export function FireTriangleExplorer() {
  const [gone, setGone] = useState<FireSide | null>(null)
  const reduce = useReducedMotion()
  const pick = (s: FireSide) => setGone(g => (g === s ? null : s))
  return (
    <div className="widget firetri">
      <FireTriangle removed={gone} onPick={pick} />
      <div>
        <p className="widget-sub">Fire needs all three sides. Take one away to put it out.</p>
        <div className="firetri-actions">
          {(Object.keys(SIDES) as FireSide[]).map(s => (
            <button key={s} className={`btn-ghost side-${s}${gone === s ? ' on' : ''}`} aria-pressed={gone === s} onClick={() => pick(s)}>
              {SIDES[s].action}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {gone ? (
              <motion.div key={gone} className={`fire-card side-${gone}`} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <p className="fire-card-name">No {SIDES[gone].name.toLowerCase()}: the fire goes out</p>
                <p className="tag">{SIDES[gone].how}</p>
                <p>{SIDES[gone].aboard}</p>
                <button className="btn-text" onClick={() => setGone(null)}>
                  Relight it
                </button>
              </motion.div>
            ) : (
              <motion.p key="burning" className="widget-note" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Burning: heat, fuel and oxygen are all there. On a boat there’s plenty of all three, and nowhere to walk away to.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

/* ---------- extinguisher classes ---------- */

export function FireClassSorter() {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<(FireClass | null)[]>(() => BURNING.map(() => null))
  const reduce = useReducedMotion()
  const done = i >= BURNING.length
  const item = BURNING[Math.min(i, BURNING.length - 1)]
  const given = answers[i]
  const score = answers.filter((a, k) => a === BURNING[k].cls).length
  const answer = (c: FireClass) => setAnswers(a => a.map((v, k) => (k === i ? c : v)))
  return (
    <div className="widget fireclass">
      <div className="fireclass-key">
        {(Object.keys(CLASSES) as FireClass[]).map(c => (
          <div key={c} className="fireclass-key-row">
            <ClassBadge cls={c} />
            <p>
              <strong>{CLASSES[c].name}</strong>
              <span>{CLASSES[c].examples}</span>
            </p>
          </div>
        ))}
      </div>
      {done ? (
        <div className="fireclass-done" aria-live="polite">
          <p className="fire-card-name">
            {score} of {BURNING.length} right
          </p>
          <p>Your boat’s required 5BC (or 10BC) extinguisher covers classes B and C: the fuel, propane and electrical fires. On class A fires water also works; on B and C it never does.</p>
          <button
            className="btn"
            onClick={() => {
              setAnswers(BURNING.map(() => null))
              setI(0)
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="fireclass-play">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={item.id} initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
              <BurningItem item={item.id} label={`Burning: ${item.name}`} />
            </motion.div>
          </AnimatePresence>
          <div>
            <p className="cob-n">
              Fire {i + 1} of {BURNING.length}
            </p>
            <p className="fire-card-name">{item.name}</p>
            <div className="fireclass-choices" role="group" aria-label="Class of fire">
              {(Object.keys(CLASSES) as FireClass[]).map(c => {
                const state = given ? (c === item.cls ? ' right' : c === given ? ' wrong' : '') : ''
                return (
                  <button key={c} className={`fireclass-btn${state}`} disabled={!!given} onClick={() => answer(c)}>
                    <ClassBadge cls={c} size={30} />
                    <span>
                      Class {c}
                      <span className="sr-only">: {CLASSES[c].name}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div aria-live="polite">
              {given && (
                <>
                  <p className={given === item.cls ? 'ok-text' : 'warn-text'}>{given === item.cls ? 'Right.' : `Not quite: class ${item.cls}.`}</p>
                  <p className="fireclass-why">
                    {item.why} {bcCovers(item.cls) ? 'A BC extinguisher is rated for it.' : ''}
                  </p>
                  <button className="btn" onClick={() => setI(x => x + 1)}>
                    {i === BURNING.length - 1 ? 'See score' : 'Next fire'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- where the gases go ---------- */

export function GasExplorer() {
  const [gas, setGas] = useState<BoatGas>('propane')
  const [cleared, setCleared] = useState(false)
  const reduce = useReducedMotion()
  const g = GASES[gas]
  return (
    <div className="widget gasx">
      <Segmented
        label="Gas"
        value={gas}
        onChange={v => {
          setGas(v)
          setCleared(false)
        }}
        options={(Object.keys(GASES) as BoatGas[]).map(k => ({ value: k, label: GASES[k].name }))}
      />
      <GasCutaway gas={gas} cleared={cleared} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={gas} className="gas-card" style={{ borderLeftColor: GAS_COLOR[gas] }} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">
          <p className="fire-card-name">
            {g.name}
            {g.overlooked && <span className="gas-flag">Often overlooked (exam answer)</span>}
          </p>
          <p className="tag">Source: {g.source}</p>
          <p>{g.collects}</p>
          <p>{g.prevent}</p>
        </motion.div>
      </AnimatePresence>
      <button className="btn-ghost" onClick={() => setCleared(c => !c)} aria-pressed={cleared}>
        {cleared ? 'Let it build up again' : g.clear}
      </button>
    </div>
  )
}

/* ---------- refuelling ---------- */

export function RefuelSequence() {
  const [step, setStep] = useState(0)
  const reduce = useReducedMotion()
  const s = REFUEL_STEPS[step]
  const last = step === REFUEL_STEPS.length - 1
  return (
    <div className="widget refuel">
      <RefuelScene step={step} />
      <ol className="refuel-dots" aria-label="Refuelling steps">
        {REFUEL_STEPS.map((r, i) => (
          <li key={r.title}>
            <button className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${r.title}`} onClick={() => setStep(i)}>
              {i + 1}
            </button>
          </li>
        ))}
      </ol>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} className="cob-bubble" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">
          <p className="cob-n">
            Step {step + 1} of {REFUEL_STEPS.length}
          </p>
          <p className="cob-cmd">{s.title}</p>
          <p>{s.body}</p>
        </motion.div>
      </AnimatePresence>
      <div className="cob-nav">
        <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(x => x - 1)}>
          Back
        </button>
        <button className="btn" onClick={() => setStep(x => (last ? 0 : x + 1))}>
          {last ? 'Start over' : 'Next step'}
        </button>
      </div>
    </div>
  )
}
