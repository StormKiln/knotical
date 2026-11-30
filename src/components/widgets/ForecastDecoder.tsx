import { useId, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { FORECAST_LINES, OPTIONS, PHRASES, QUESTION, phraseById } from '../../lib/forecastDecoder'
import '../../forecastDecoder.css'

/** A made-up marine forecast whose phrases can each be tapped for what they mean, then a "would you go?" call (#422). */
export default function ForecastDecoder() {
  const reduced = useReducedMotion()
  const uid = useId()
  const [sel, setSel] = useState<string | null>(null)
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set())
  const [choice, setChoice] = useState<string | null>(null)
  const phrase = sel ? phraseById(sel) : null
  const picked = OPTIONS.find(o => o.id === choice)

  const open = (id: string) => {
    setSel(id)
    setSeen(s => new Set(s).add(id))
  }

  return (
    <div className="fd">
      <p className="fd-hint">
        Tap any phrase to see what it means. <span className="fd-count">{seen.size} of {PHRASES.length} read</span>
      </p>
      <div className="fd-sheet" role="group" aria-labelledby={`${uid}-tag`}>
        <p id={`${uid}-tag`} className="fd-tag">
          Made-up forecast, invented area
        </p>
        {FORECAST_LINES.map((line, i) => (
          <p key={i} className="fd-line">
            {line.map(id => {
              const p = phraseById(id)
              return (
                <button key={id} type="button" className={`fd-phrase${sel === id ? ' on' : ''}${seen.has(id) ? ' seen' : ''}`} aria-pressed={sel === id} onClick={() => open(id)}>
                  {p.text}
                </button>
              )
            })}
          </p>
        ))}
      </div>
      <div className="fd-said" aria-live="polite">
        {phrase ? (
          <motion.div key={phrase.id} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <p className="fd-kind">{phrase.kind}</p>
            <p>
              <strong>“{phrase.text}”</strong>
            </p>
            <p>{phrase.means}</p>
            <p className="fd-today">
              <strong>Today:</strong> {phrase.today}
            </p>
          </motion.div>
        ) : (
          <p className="fd-empty">Pick a phrase to see its meaning here.</p>
        )}
      </div>

      <fieldset className="fd-call">
        <legend>Would you go?</legend>
        <p>{QUESTION}</p>
        {OPTIONS.map(o => (
          <label key={o.id} className={`fd-opt${choice === o.id ? (o.ok ? ' ok' : ' no') : ''}`}>
            <input type="radio" name={`${uid}-go`} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
        <div className={`fd-verdict${picked ? (picked.ok ? ' ok' : ' no') : ''}`} aria-live="polite">
          {picked && (
            <p>
              <strong>{picked.ok ? 'Right. ' : 'Think again. '}</strong>
              {picked.why}
            </p>
          )}
        </div>
      </fieldset>
    </div>
  )
}
