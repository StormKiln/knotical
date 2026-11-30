import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { BodyFigure } from '../../visuals/Body'
import { CASUALTIES, START, finished, next, pick } from '../../lib/hypoTriage'
import { palette } from './Hypothermia'
import '../../hypoTriage.css'

/**
 * Treating hypothermia: triage drill (#416). Three casualties, one at a time; pick the next action from the
 * lesson’s list. A wrong pick shows the consequence as the lesson gives it; the right ones show the lesson’s step.
 */
export default function HypothermiaTriage() {
  const reduce = useReducedMotion() ?? false
  const [d, setD] = useState(START)
  const c = CASUALTIES[d.at]
  const done = finished(d)
  const last = d.tried.length ? c.choices.find(x => x.id === d.tried[d.tried.length - 1]) : undefined
  // A right pick disables the focused button, and Next / Start again unmount theirs: move focus on so it isn't lost.
  // A wrong pick only marks its button aria-disabled (pick() ignores a repeat), so focus stays on it.
  const onward = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (d.cleared) onward.current?.focus()
    else if (moved.current) list.current?.querySelector('button')?.focus()
    moved.current = false
  }, [d.cleared, d.at])
  const go = (to: typeof d) => {
    moved.current = true
    setD(to)
  }

  return (
    <div className="widget htri">
      <p className="widget-sub">
        Triage drill: casualty {d.at + 1} of {CASUALTIES.length}. What do you do next?
      </p>
      <div className="htri-grid">
        <div className="htri-figure">
          <BodyFigure face={c.face} palette={palette(c.cold)} shiver={c.shiver} label={`Casualty: ${c.name.toLowerCase()}.`} />
        </div>
        <div className="htri-panel">
          <h4 className="htri-name">{c.name}</h4>
          <p className="htri-seen">{c.seen}</p>
          <ul ref={list} className="htri-choices" aria-label="Next action">
            {c.choices.map(ch => {
              const tried = d.tried.includes(ch.id)
              return (
                <li key={ch.id}>
                  <button type="button" className={`htri-choice${tried ? (ch.ok ? ' right' : ' wrong') : ''}`} disabled={d.cleared} aria-disabled={tried || undefined} onClick={() => setD(pick(d, ch.id))}>
                    {tried && <span aria-hidden="true">{ch.ok ? '✓ ' : '✗ '}</span>}
                    {ch.label}
                    {tried && <span className="sr-only">{ch.ok ? ' (right)' : ' (wrong)'}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
          <div aria-live="polite" className="htri-live">
            <AnimatePresence mode="wait" initial={false}>
              {last && (
                <motion.div key={last.id} className={`htri-says ${last.ok ? 'right' : 'wrong'}`} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <p>
                    <strong>{last.ok ? 'Right. ' : 'Not that. '}</strong>
                    {last.says}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {d.cleared && (
            <div className="htri-treat">
              <p className="htri-treat-head">{c.stage}:</p>
              <ul>
                {c.treatment.map(t => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {done ? (
                <p className="widget-note">
                  Done: {d.firstTry} of {CASUALTIES.length} right on the first pick.{' '}
                  <button ref={onward} type="button" className="btn-ghost htri-btn" onClick={() => go(START)}>
                    Start again
                  </button>
                </p>
              ) : (
                <button ref={onward} type="button" className="btn htri-btn" onClick={() => go(next(d))}>
                  Next casualty
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
