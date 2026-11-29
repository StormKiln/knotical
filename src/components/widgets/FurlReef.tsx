import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { SailDiagram } from '../../visuals/SailDiagrams'
import { EXCESSIVE_HEEL } from '../../visuals/heel'
import { heelTone } from '../../visuals/HeelScene'
import { JIFFY_STEPS, TABLE_MAX, furledArea, furlWords, planHeadsail, reefArea, reefHeel, sailSelection, windBand } from '../../visuals/sailArea'
import { HANKED_VS_FURLING, headsail, planWords } from '../../content/sails'
import { Meter } from './HeelHelm'
import { LiveReadout } from '../LiveReadout'

/** Roll a furling headsail in and out with the furling line (slides 12–13). */
export function FurlExplainer() {
  const reduce = useReducedMotion() ?? false
  const [f, setF] = useState(0)
  const pct = Math.round(f * 100)
  return (
    <div className="widget furl-x">
      <SailDiagram id="furler" furl={f} animate={!reduce} label={`Roller-furling headsail, ${Math.round(furledArea(f) * 100)} percent of the sail set`} />
      <label className="range">
        <span>
          Furling line: <strong>{pct === 0 ? 'let out' : pct === 100 ? 'pulled all the way in' : `pulled in ${pct}%`}</strong>
        </span>
        <input type="range" min={0} max={100} step={5} value={pct} onChange={e => setF(+e.target.value / 100)} aria-valuetext={furlWords(f)} />
        <span className="up-scale" aria-hidden>
          <span>← ease line, haul sheet: unfurl</span>
          <span>pull line: furl →</span>
        </span>
      </label>
      <div className="fx-actions">
        <button type="button" className="btn-ghost" onClick={() => setF(1)} disabled={f === 1}>
          Furl it away
        </button>
        <button type="button" className="btn-ghost" onClick={() => setF(0.4)}>
          Partly furl (reef)
        </button>
        <button type="button" className="btn-ghost" onClick={() => setF(0)} disabled={f === 0}>
          Unfurl
        </button>
      </div>
      <LiveReadout as="p" className="fx-readout">
        {furlWords(f)}
      </LiveReadout>
      <p className="widget-note">Pulling the furling line turns the drum, and the sail wraps round the foil while the swivel lets it turn under the halyard. To set it again, let the furling line run and haul in the sheet. Compare a hanked-on sail: {HANKED_VS_FURLING.hanked.charAt(0).toLowerCase() + HANKED_VS_FURLING.hanked.slice(1)}</p>
    </div>
  )
}

const KN = 22

/** Step through taking a first jiffy reef, watching area and heel fall (slides 15–17). */
export function JiffyReef() {
  const reduce = useReducedMotion() ?? false
  const [i, setI] = useState(0)
  const [tight, setTight] = useState(false)
  const step = JIFFY_STEPS[i]
  const last = i === JIFFY_STEPS.length - 1
  const heel = reefHeel(KN, step)
  return (
    <div className="widget jiffy-x">
      <ol className="jx-steps" aria-label="Steps">
        {JIFFY_STEPS.map((s, j) => (
          <li key={s.title}>
            <button type="button" className={j === i ? 'on' : j < i ? 'done' : ''} aria-current={j === i ? 'step' : undefined} onClick={() => setI(j)}>
              <span className="jx-n">{j + 1}</span>
              <span className="jx-t">{s.title}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="jx-stage">
        <SailDiagram id="reef" luff={step.luff} leech={step.leech} tied={step.tied} tight={last && tight} slack={step.slack} animate={!reduce} label={`Mainsail at the boom: step ${i + 1}, ${step.title}`} />
        <div className="hh-meters jx-meters">
          <Meter label="Mainsail area" value={reefArea(step) * 100} unit="%" max={100} tone="#0f3a5c" />
          <Meter label={`Heel in ${KN} kn`} value={heel} unit="°" max={45} warn={EXCESSIVE_HEEL} tone={heelTone(heel)} note={heel > EXCESSIVE_HEEL ? 'Excessive' : undefined} />
        </div>
      </div>
      <div className="jx-text" aria-live="polite">
        <p className="jx-title box-title">
          {i + 1}. {step.title}
        </p>
        <p>{step.text}</p>
        {last && tight && <p className="warn-text">Too tight: the reef points now carry the load the cringles should, and the cloth can tear at each one. Tie them loosely; get the luff and leech cringles tight instead.</p>}
      </div>
      <div className="jx-nav">
        <button type="button" className="btn-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
          ← Back
        </button>
        {last && (
          <label className="jx-tight">
            <input type="checkbox" checked={tight} onChange={e => setTight(e.target.checked)} /> Tie the points tight
          </label>
        )}
        <button type="button" className="btn-ghost" onClick={() => (last ? (setI(0), setTight(false)) : setI(i + 1))}>
          {last ? 'Start again' : 'Next →'}
        </button>
      </div>
      <p className="widget-note">Heel from the same illustrative model as the heel-and-helm explainer. A second reef repeats the same steps with the next row of cringles and points up the sail; shaking a reef out is the same in reverse: untie the points first.</p>
    </div>
  )
}

/**
 * Choose the sails for the wind (#216): the Section V course table (slide 24) picks the plan, the numbered headsails
 * (Section I slides 7–10) name the sail. Where the table gives two choices, both can be drawn.
 */
export function HeadsailWind() {
  const reduce = useReducedMotion() ?? false
  const [kn, setKn] = useState(8)
  // which of the table's choices is drawn, remembered per row (the first, unless you pick the other)
  const [alt, setAlt] = useState({ row: -1, i: 0 })
  const sel = sailSelection(kn)
  const plans = sel?.row.plans ?? []
  const plan = plans[sel && alt.row === sel.row.from ? Math.min(alt.i, plans.length - 1) : 0]
  const id = plan ? planHeadsail(plan, kn) : 's4'
  const h = id ? headsail(id) : null
  const main = plan?.main ?? 'none'
  const words = plan ? planWords(plan) : 'storm jib'
  const title = words[0].toUpperCase() + words.slice(1)
  return (
    <div className="widget hsw-x">
      <SailDiagram id="sailplan" sails={id ? [id] : []} main={main} animate={!reduce} label={`A fractional rig in ${kn} knots of true wind, carrying ${h ? `the ${h.name}` : 'no headsail'} and ${main === 'full' ? 'a full main' : main === 'reefed' ? 'a reefed main' : 'no mainsail (stowed on the boom)'}`} />
      <label className="range">
        <span>
          True wind speed <strong>{kn} knots</strong>
        </span>
        <input type="range" min={0} max={45} value={kn} onChange={e => setKn(+e.target.value)} aria-label="True wind speed in knots" aria-valuetext={`${kn} knots: ${sel ? sel.row.plans.map(planWords).join(' or ') : 'beyond the course table'}`} />
      </label>
      {plans.length > 1 && (
        <div className="segmented hsw-alt" role="group" aria-label="The course table gives two choices">
          {plans.map((p, i) => (
            <button key={planWords(p)} type="button" className={plan === p ? 'on' : ''} aria-pressed={plan === p} onClick={() => setAlt({ row: sel!.row.from, i })}>
              {planWords(p)[0].toUpperCase() + planWords(p).slice(1)}
            </button>
          ))}
        </div>
      )}
      <LiveReadout className="fx-readout">
        <p>
          <strong>{title}</strong>
          {h ? (
            <>
              {': '}
              <strong>{h.name}</strong>
              {h.pct ? `, ${h.pct} of the foretriangle` : ''}. {h.wind}
            </>
          ) : (
            '.'
          )}
        </p>
        <p>{sel ? sel.sentence : `Beyond the course table: over ${TABLE_MAX} knots is a gale. If you are caught out, a storm jib; better, stay in harbour.`}</p>
        <p className="hsw-band">{windBand(kn)}</p>
      </LiveReadout>
      <p className="widget-note">
        A guide only: when to change down depends on the boat, the sea and the crew. The Section I slides name the numbered headsails but give no wind speeds; the change-down points here are the Section V course table’s, which switches from the genoa to the jib at 13 knots. On a roller-furling boat you would partly furl the genoa instead of changing sails. Basic Cruising itself is for winds under 15 knots.
      </p>
    </div>
  )
}
