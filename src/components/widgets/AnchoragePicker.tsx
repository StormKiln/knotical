import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { AnchorageChart } from '../../visuals/AnchorageChart'
import { BOAT, BOTTOM_NAME, CONSIDERATION_NAME, PICKER_ANCHORS, SPOTS, TIDE_RANGE, checkSpot, type Level, type PickerAnchor, type Pt, type Situation, type Status } from '../../visuals/anchorage'
import { compass } from '../../visuals/leeShore'
import { SCOPE_RULES, anchorType, ratio } from '../../content/terms'
import { FigScroll } from '../FigScroll'

/**
 * "Pick the anchorage" (#241): choose the situation, the anchor aboard, the wind and the tide, then drop the anchor
 * on a lettered spot or anywhere on the water. The swing circle is drawn for the course scope and each of the course's
 * considerations (depth, bottom, obstructions, swing room) plus shelter gets a verdict, as text.
 */

const WINDS = [0, 45, 90, 135, 180, 225, 270, 315]
const MARK: Record<Status, string> = { pass: 'Pass', warn: 'Check', fail: 'Fail' }

export default function AnchoragePicker() {
  const reduce = useReducedMotion() ?? false
  const [situation, setSituation] = useState<Situation>('overnight')
  const [anchor, setAnchor] = useState<PickerAnchor>('plough')
  const [wind, setWind] = useState(0)
  const [level, setLevel] = useState<Level>('none')
  const [spot, setSpot] = useState<{ at: Pt; letter?: string } | null>(null)
  const c = { situation, anchor, wind, level }
  const check = spot ? checkSpot(spot.at, c) : null
  const fails = check?.verdicts.filter(v => v.status === 'fail') ?? []
  const where = spot ? (spot.letter ? `Spot ${spot.letter}` : 'Your spot') : ''
  const summary = check ? (check.ok ? `${where}: a good spot. All five checks pass.` : fails.length ? `${where}: not here. It fails ${fails.map(f => CONSIDERATION_NAME[f.id].toLowerCase()).join(' and ')}.` : `${where}: usable, but check the warning.`) : 'Pick a lettered spot, or tap anywhere on the water, to drop the anchor.'
  const label = `Chart of a cove, open to the south, wind from the ${compass(wind)}. Spots A to G are marked.${check && spot ? ` ${where}: ${check.depth} feet, ${BOTTOM_NAME[check.bottom]} bottom, swing circle ${check.radius} feet.` : ''}`
  return (
    <div className="widget anchorage">
      <p className="widget-sub">
        Your boat: {BOAT.loa} ft long, draws {BOAT.draft} ft, bow chock {BOAT.bow} ft above the water, {BOAT.rode} ft of rode aboard.
      </p>
      <div className="anc-controls">
        <Segmented label="Situation" value={situation} onChange={setSituation} options={SCOPE_RULES.map(r => ({ value: r.id, label: `${r.label} ${ratio(r.course)}` }))} />
        <Segmented label="Anchor aboard" value={anchor} onChange={setAnchor} options={PICKER_ANCHORS.map(a => ({ value: a, label: anchorType(a).name }))} />
        <Segmented label="Wind from" value={String(wind)} onChange={v => setWind(+v)} options={WINDS.map(w => ({ value: String(w), label: compass(w) }))} />
        <Segmented label="Tide or water level" value={level} onChange={setLevel} options={[{ value: 'none', label: 'No tide (lake or river)' }, { value: 'tidal', label: `${TIDE_RANGE.tidal} ft tide range` }]} />
      </div>
      <div className="anc-stage">
        <FigScroll min={520} label="Anchorage chart">
          <AnchorageChart wind={wind} label={label} reduce={reduce} chosen={check && spot ? { at: spot.at, radius: check.radius, letter: spot.letter, ok: check.ok } : null} onPick={at => setSpot({ at })} />
        </FigScroll>
        <div className="anc-side">
          <div className="anc-spots" role="group" aria-label="Drop the anchor at a spot">
            {SPOTS.map(s => (
              <button key={s.id} type="button" className={`chip${spot?.letter === s.id ? ' on' : ''}`} aria-pressed={spot?.letter === s.id} onClick={() => setSpot({ at: s.at, letter: s.id })}>
                Spot {s.id}
              </button>
            ))}
          </div>
          <p className={`anc-summary${check ? (check.ok ? ' ok' : fails.length ? ' bad' : ' warn') : ''}`} aria-live="polite">
            {summary}
          </p>
          {check && (
            <ul className="anc-verdicts">
              <AnimatePresence initial={false}>
                {check.verdicts.map((v, i) => (
                  <motion.li key={`${v.id}-${v.status}-${v.text}`} className={`anc-v ${v.status}`} initial={reduce ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25, delay: reduce ? 0 : i * 0.04 }}>
                    <span className="anc-mark">{MARK[v.status]}</span>
                    <span>
                      <strong>{CONSIDERATION_NAME[v.id]}.</strong> {v.text}
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
