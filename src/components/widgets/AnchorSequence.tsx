import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { AnchorFrameView, DRAG, FIXED, STEPS, WEIGH, WHO } from '../../visuals/AnchorFrameView'
import '../../tackGybe.css'
import '../../anchorSeq.css'
import { useFocusRescue } from '../../lib/useFocusRescue'

/**
 * Setting the anchor, step by step, in side view, with a small chart view for the anchor bearings. Follows the
 * lesson's Steps and the handout: consult the chart and tide tables first; if it drags, the first action is to
 * increase scope. The helm and crew calls and the weighing phase follow the Section IX deck (slides 8–14; #265).
 * The drawing itself is AnchorFrameView.
 */
export function AnchorSequence() {
  const reduce = useReducedMotion()
  const [step, setStep] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  useFocusRescue(root, '.cob-nav .btn')
  const [drag, setDrag] = useState<'none' | 'dragging' | 'fixed'>('none')
  /** the weighing step, or null while setting */
  const [weigh, setWeigh] = useState<number | null>(null)
  const f = weigh !== null ? WEIGH[weigh] : drag === 'dragging' ? DRAG : drag === 'fixed' ? FIXED : STEPS[step]
  const last = step === STEPS.length - 1
  const go = (n: number) => {
    setDrag('none')
    setWeigh(null)
    setStep(n)
  }
  const back = () => {
    if (weigh !== null) setWeigh(weigh === 0 ? null : weigh - 1)
    else if (drag !== 'none') setDrag('none')
    else go(step - 1)
  }
  const mode = weigh !== null ? 'weigh' : drag
  const counter = weigh !== null ? `Weighing anchor: step ${weigh + 1} of ${WEIGH.length}` : drag === 'none' ? `Setting: step ${step + 1} of ${STEPS.length}` : 'What if it drags?'
  const said = (f.calls ?? []).map(c => `${WHO[c.who]}: “${c.text}”`).join(' ')
  return (
    <div ref={root} className="widget anchorseq">
      <div className="as-stage">
        <AnchorFrameView f={f} reduce={!!reduce} first={step === 0 && mode === 'none'} weighing={weigh !== null} dragging={mode !== 'none' && mode !== 'weigh'} />
      </div>
      <div className="cob-steps">
        <AnimatePresence mode="wait">
          <motion.div key={`${step}-${drag}-${weigh}`} className={`cob-bubble as-bubble ${mode}`} initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="cob-n">{counter}</p>
            <p className="cob-cmd">{f.title}</p>
            {f.calls && (
              <div className="tg-calls as-calls">
                {f.calls.map((c, i) => (
                  <motion.p key={i} className={`tg-call as-${c.who}`} initial={reduce ? false : { opacity: 0, y: 8, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: reduce ? 0 : 0.15 + i * 0.5, type: 'spring', stiffness: 260, damping: 20 }}>
                    <span className="tg-who">{WHO[c.who]}</span> “{c.text}”
                  </motion.p>
                ))}
              </div>
            )}
            <p>{f.note}</p>
          </motion.div>
        </AnimatePresence>
        <div className="cob-nav">
          <button className="btn-ghost" disabled={step === 0 && mode === 'none'} onClick={back}>
            Back
          </button>
          {weigh !== null ? (
            weigh < WEIGH.length - 1 ? (
              <button className="btn" onClick={() => setWeigh(weigh + 1)}>
                Next step
              </button>
            ) : (
              <button className="btn" onClick={() => go(0)}>
                Start over
              </button>
            )
          ) : !last ? (
            <button className="btn" onClick={() => go(step + 1)}>
              Next step
            </button>
          ) : drag === 'dragging' ? (
            <button className="btn" onClick={() => setDrag('fixed')}>
              Increase scope
            </button>
          ) : (
            <>
              {drag === 'none' && (
                <button className="btn-ghost" onClick={() => setDrag('dragging')}>
                  What if it drags?
                </button>
              )}
              <button
                className="btn"
                onClick={() => {
                  setDrag('none')
                  setWeigh(0)
                }}
              >
                Weigh anchor
              </button>
            </>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {f.title}. {said} {f.note}
        </p>
      </div>
    </div>
  )
}

export default AnchorSequence
