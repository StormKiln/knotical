import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { EMERGENCIES, firstActionDistractors, type Emergency, type EmergencyId } from '../../content/seamanship'
import { EmergencyScene } from '../../visuals/EmergencyScene'
import { gradeText } from '../../quiz/grade'
import { pick, shuffle } from '../../lib/random'
import { Segmented } from '../ui'

type Mode = 'pick' | 'type'
interface Card {
  n: number
  e: Emergency
  scene: string
  options: string[]
}

let dealt = 0
const deal = (e: Emergency): Card => ({ n: ++dealt, e, scene: pick(e.scenes), options: shuffle([e.first, ...firstActionDistractors(e)]) })

/** Scenario cards: name the FIRST action, then see the follow-up. Misses come back round until every one is right. */
export function EmergencyDrill() {
  const reduce = useReducedMotion()
  const [mode, setMode] = useState<Mode>('pick')
  const [queue, setQueue] = useState<EmergencyId[]>(() => shuffle(EMERGENCIES.map(e => e.id)))
  const [card, setCard] = useState<Card>(() => deal(EMERGENCIES.find(e => e.id === queue[0])!))
  const [answer, setAnswer] = useState<{ given: string; right: boolean } | null>(null)
  const [typed, setTyped] = useState('')
  const [known, setKnown] = useState<Set<EmergencyId>>(new Set())
  const [tries, setTries] = useState(0)
  const next = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const focusNext = useRef(false)
  /** After Next, put focus on the new card's first answer control once it has animated in. */
  const cardRef = (el: HTMLDivElement | null) => {
    if (!el || !focusNext.current) return
    focusNext.current = false
    el.querySelector<HTMLElement>('input, button.opt')?.focus()
  }
  const canType = mode === 'type' && !!card.e.typed
  const done = known.size === EMERGENCIES.length

  useEffect(() => {
    if (answer) next.current?.focus()
  }, [answer])

  const submit = (given: string) => {
    if (answer) return
    const right = given === card.e.first || (!!card.e.typed && gradeText(card.e.typed, given))
    setAnswer({ given, right })
    setTries(t => t + 1)
    if (right) setKnown(k => new Set(k).add(card.e.id))
  }

  const advance = () => {
    const [cur, ...rest] = queue
    // a miss goes back in a few cards later; a hit leaves the deck
    let q = answer?.right ? rest : [...rest.slice(0, 3), cur, ...rest.slice(3)]
    if (!q.length) q = shuffle(EMERGENCIES.map(e => e.id))
    setQueue(q)
    setCard(deal(EMERGENCIES.find(e => e.id === q[0])!))
    setAnswer(null)
    setTyped('')
    focusNext.current = true
  }

  const restart = () => {
    const q = shuffle(EMERGENCIES.map(e => e.id))
    setQueue(q)
    setCard(deal(EMERGENCIES.find(e => e.id === q[0])!))
    setAnswer(null)
    setTyped('')
    setKnown(new Set())
    setTries(0)
  }

  const dots = useMemo(() => EMERGENCIES.map(e => ({ id: e.id, what: e.what, on: known.has(e.id) })), [known])
  const fade = reduce ? { initial: false as const, animate: { opacity: 1 } } : { initial: { opacity: 0, y: 14, rotate: -1.5 }, animate: { opacity: 1, y: 0, rotate: 0 }, exit: { opacity: 0, y: -10, rotate: 1 } }

  return (
    <div className="widget drill">
      <div className="drill-bar">
        <Segmented
          label="Answer by"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'pick', label: 'Pick the first move' },
            { value: 'type', label: 'Type it' },
          ]}
        />
        <div className="drill-score" aria-label={`${known.size} of ${EMERGENCIES.length} first actions known`}>
          <span className="drill-dots" aria-hidden="true">
            {dots.map(d => (
              <i key={d.id} className={d.on ? 'on' : ''} title={d.what} />
            ))}
          </span>
          <span>
            {known.size}/{EMERGENCIES.length}
          </span>
        </div>
      </div>

      {done ? (
        <motion.div className="drill-done" initial={reduce ? false : { scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} aria-live="polite">
          <p className="ws-cat">
            All {EMERGENCIES.length} first moves, in {tries} cards.
          </p>
          <p>That’s the whole of the handout’s Section C Q12, plus the broken halyard and backstay from your Section VII slides. Run it again tomorrow: recall fades fastest in the first day.</p>
          <button type="button" className="btn" onClick={restart}>
            Shuffle and go again
          </button>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={card.n} ref={cardRef} className="drill-card" {...fade} transition={{ duration: 0.28 }}>
            <div className="drill-scene">
              <EmergencyScene id={card.e.id} size={260} />
            </div>
            <div className="drill-body">
              <p className="drill-kicker">{card.e.what}</p>
              <p className="drill-story">{card.scene}</p>
              <p className="drill-q" id="drill-q">
                What’s your FIRST action?
              </p>
              {canType ? (
                <form
                  className="drill-type"
                  onSubmit={e => {
                    e.preventDefault()
                    if (typed.trim()) submit(typed)
                  }}
                >
                  <input ref={input} className="fill-input" value={typed} onChange={e => setTyped(e.target.value)} disabled={!!answer} placeholder="Type the first action" aria-labelledby="drill-q" autoComplete="off" />
                  <button type="submit" className="btn" disabled={!!answer || !typed.trim()}>
                    Check
                  </button>
                </form>
              ) : (
                <>
                  {mode === 'type' && <p className="hint">This one is long to type: pick it.</p>}
                  <div className="choices" role="group" aria-labelledby="drill-q">
                    {card.options.map((o, i) => {
                      const state = answer ? (o === card.e.first ? ' correct' : o === answer.given ? ' wrong' : ' dim') : ''
                      return (
                        <button key={o} type="button" className={`opt${state}`} onClick={() => submit(o)} disabled={!!answer} aria-pressed={answer?.given === o || undefined}>
                          <span className="opt-key">{String.fromCharCode(65 + i)}</span>
                          <span>{o}</span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
              <div aria-live="polite">
                {answer && (
                  <div className={`drill-feedback ${answer.right ? 'ok' : 'bad'}`}>
                    <p className="drill-verdict">{answer.right ? 'Right first move.' : `First: ${card.e.first.toLowerCase()}.`}</p>
                    {!answer.right && canType && <p className="drill-gave">You wrote “{answer.given}”.</p>}
                    <ol className="drill-steps">
                      <motion.li initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="first">
                        {card.e.first}
                      </motion.li>
                      {card.e.steps.map((s, i) => (
                        <motion.li key={s} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduce ? 0 : 0.25 + i * 0.3 }}>
                          {s}
                        </motion.li>
                      ))}
                    </ol>
                    {card.e.more && (
                      <details className="drill-more-box">
                        <summary className="drill-more-h">More from your Section VII slides</summary>
                        <ul className="drill-more">
                          {card.e.more.map(m => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    <button ref={next} type="button" className="btn" onClick={advance}>
                      {answer.right ? 'Next emergency' : 'Next (this one comes back)'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
