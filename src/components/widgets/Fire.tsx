import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Segmented } from '../ui'
import { BurningItem, ClassBadge, FireTriangle, GAS_COLOR, GasCutaway, RefuelScene } from '../../visuals/Fire'
import type { BoatGas, FireSide } from '../../visuals/spec'
import { BURNING, CLASSES, DECK_REFUEL_ORDER, GASES, REFUEL_GROUPS, REFUEL_STEPS, SIDES, bcCovers, placedRight, type FireClass, type RefuelStep } from './fireFacts'
import { QuestionView } from '../../quiz/QuestionView'
import type { Order } from '../../quiz/types'
import '../../fuelDivers.css'
import { FigScroll } from '../FigScroll'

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

/** The course deck's four explosion hazards (slide 33), in its order. */
const DECK_HAZARDS: BoatGas[] = ['hydrogen', 'methane', 'propane', 'gasoline']

export function GasExplorer() {
  const [gas, setGas] = useState<BoatGas>('propane')
  const [cleared, setCleared] = useState(false)
  const [locker, setLocker] = useState(false)
  const reduce = useReducedMotion()
  const g = GASES[gas]
  const sealed = gas === 'propane' && locker
  return (
    <div className="widget gasx">
      <div className="gasx-hazards">
        <p className="gasx-hazards-title box-title" id="gasx-hazards">
          Four explosion hazards (course deck)
        </p>
        <ol aria-labelledby="gasx-hazards">
          {DECK_HAZARDS.map(k => (
            <li key={k} className={k === gas ? 'on' : ''}>
              <i style={{ background: GAS_COLOR[k] }} aria-hidden />
              {GASES[k].deck}
            </li>
          ))}
        </ol>
      </div>
      <Segmented
        label="Gas"
        value={gas}
        onChange={v => {
          setGas(v)
          setCleared(false)
        }}
        options={(Object.keys(GASES) as BoatGas[]).map(k => ({ value: k, label: GASES[k].name }))}
      />
      <FigScroll min={460} label="Boat cutaway">
        <GasCutaway gas={gas} cleared={cleared} locker={locker} />
      </FigScroll>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={gas + sealed} className="gas-card" style={{ borderLeftColor: GAS_COLOR[gas] }} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">
          <p className="fire-card-name">
            {g.name}
            {g.overlooked && <span className="gas-flag">Often overlooked (exam answer)</span>}
          </p>
          <p className="tag">Source: {g.source}</p>
          {sealed ? <p>In a sealed locker, a leak at the tank runs down the locker’s drain and out over the side, above the waterline. With the solenoid shut, the line to the stove holds no gas. Nothing reaches the bilge.</p> : <p>{g.collects}</p>}
          <p>{g.prevent}</p>
          {g.deckNote && <p className="gas-deck-note">{g.deckNote}</p>}
        </motion.div>
      </AnimatePresence>
      <div className="gasx-actions">
        <button className="btn-ghost" onClick={() => setCleared(c => !c)} aria-pressed={cleared}>
          {cleared ? 'Let it build up again' : g.clear}
        </button>
        {gas === 'propane' && (
          <label className="toggle">
            <input type="checkbox" checked={locker} onChange={e => setLocker(e.target.checked)} />
            <span>Sealed propane locker</span>
          </label>
        )}
      </div>
    </div>
  )
}

/* ---------- refuelling: the course deck's 13 steps ---------- */

export function RefuelSequence() {
  const [mode, setMode] = useState<'steps' | 'order'>('steps')
  return (
    <div className="widget refuel">
      <Segmented
        label="Refuelling"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'steps', label: 'Step through' },
          { value: 'order', label: 'Put them in order' },
        ]}
      />
      {mode === 'steps' ? <RefuelSteps /> : <RefuelOrder />}
    </div>
  )
}

function RefuelSteps() {
  const [step, setStep] = useState(0)
  const reduce = useReducedMotion()
  const s = REFUEL_STEPS[step]
  const last = step === REFUEL_STEPS.length - 1
  const label = (r: RefuelStep) => (r.n ? `Step ${r.n}: ${r.title}` : `Extra step (Transport Canada guide): ${r.title}`)
  return (
    <>
      <RefuelScene step={step} />
      <div className="refuel-groups">
        {(Object.keys(REFUEL_GROUPS) as RefuelStep['group'][]).map(gr => (
          <div key={gr} className="refuel-group">
            <p className="refuel-group-name" id={`refuel-${gr}`}>
              {REFUEL_GROUPS[gr]}
            </p>
            <ol className="refuel-dots" aria-labelledby={`refuel-${gr}`}>
              {REFUEL_STEPS.map((r, i) =>
                r.group !== gr ? null : (
                  <li key={r.title}>
                    <button className={`${i === step ? 'on' : i < step ? 'done' : ''}${r.n ? '' : ' extra'}`} aria-current={i === step ? 'step' : undefined} aria-label={label(r)} onClick={() => setStep(i)}>
                      {r.n ?? '+'}
                    </button>
                  </li>
                ),
              )}
            </ol>
          </div>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} className="cob-bubble" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">
          <p className="cob-n">{s.n ? `Step ${s.n} of 13 · ${REFUEL_GROUPS[s.group]}` : 'Extra step: Transport Canada’s Safe Boating Guide'}</p>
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
    </>
  )
}

function RefuelOrder() {
  const [round, setRound] = useState(0)
  const [given, setGiven] = useState<string[] | null>(null)
  const q: Order = { kind: 'order', prompt: 'Put the course deck’s 13 refuelling steps in order.', items: DECK_REFUEL_ORDER }
  const right = given ? placedRight(given) : 0
  return (
    <div className="refuel-order">
      <QuestionView key={round} q={q} locked={!!given} reveal={!!given} onAnswer={a => setGiven(a.given.split(' → '))} />
      <div aria-live="polite">
        {given && (
          <div className={`hypo-card ${right === DECK_REFUEL_ORDER.length ? 'verdict-core' : 'verdict-cover'}`}>
            <p className="hypo-card-name">{right === DECK_REFUEL_ORDER.length ? 'All 13 in the deck’s order.' : `${right} of ${DECK_REFUEL_ORDER.length} in the right place.`}</p>
            <ol className="refuel-key">
              {DECK_REFUEL_ORDER.map((t, i) => (
                <li key={t} className={given[i] === t ? 'ok' : ''}>
                  {t}
                </li>
              ))}
            </ol>
            <button
              className="btn"
              onClick={() => {
                setGiven(null)
                setRound(r => r + 1)
              }}
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
