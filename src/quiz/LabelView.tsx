import { useId, useRef, useState, type CSSProperties } from 'react'
import { motion } from 'framer-motion'
import type { Label } from './types'
import { gradeLabel, labelPassed } from './grade'
import { Segmented } from '../components/ui'
import { LabelDiagram, type PinState } from '../visuals/LabelDiagram'
import type { Answer } from './QuestionView'

type Mode = 'typed' | 'bank'
const MODE_KEY = 'knotical:label-mode'

/** Typed is the exam; the word bank is the easier practice. The choice is remembered on this device. */
function useLabelMode(): [Mode, (m: Mode) => void] {
  const [mode, setMode] = useState<Mode>(() => {
    try {
      return localStorage.getItem(MODE_KEY) === 'bank' ? 'bank' : 'typed'
    } catch {
      return 'typed'
    }
  })
  return [
    mode,
    m => {
      setMode(m)
      try {
        localStorage.setItem(MODE_KEY, m)
      } catch {
        /* private mode: the choice just lasts for this page */
      }
    },
  ]
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

interface Props {
  q: Label
  locked: boolean
  reveal: boolean
  onAnswer: (a: Answer) => void
  /** a finished answer to show (the results screen), instead of a blank form */
  initial?: string[]
}

/** Label-the-diagram: a picture with numbered pins, and the names to write (or pick) against each number. */
export function LabelView({ q, locked, reveal, onAnswer, initial }: Props) {
  const uid = useId()
  const [mode, setMode] = useLabelMode()
  const [values, setValues] = useState<string[]>(() => initial ?? q.pins.map(() => ''))
  const [active, setActive] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const check = useRef<HTMLButtonElement>(null)
  const grade = locked ? gradeLabel(q, values) : null
  const filled = values.filter(v => v.trim()).length
  const n = q.pins.length

  const states: PinState[] = q.pins.map((_, i) => (grade ? (reveal ? (grade.right[i] ? 'right' : 'wrong') : 'done') : values[i].trim() ? 'filled' : 'idle'))
  const set = (i: number, v: string) => setValues(s => s.map((x, j) => (j === i ? v : x)))

  const focusPin = (i: number) => {
    if (locked) return
    if (mode === 'typed') inputs.current[i]?.focus()
    else {
      setActive(i)
      setNote(`Pin ${i + 1} selected. Choose a word from the bank.`)
    }
  }

  const place = (word: string) => {
    if (locked) return
    const empty = values.findIndex(v => !v.trim())
    const i = active ?? (empty === -1 ? null : empty)
    if (i === null) {
      setNote('Every pin has a word. Clear one, or select a pin, to change it.')
      return
    }
    const next = values.map(v => (same(v, word) ? '' : v))
    next[i] = word
    setValues(next)
    // move on to the next pin still waiting, wrapping round
    const order = [...next.keys()].map(k => (i + 1 + k) % n)
    const to = order.find(j => !next[j].trim()) ?? null
    setActive(to)
    setNote(`${word} placed on pin ${i + 1}.${to === null ? ' All pins filled.' : ` Pin ${to + 1} is next.`}`)
  }

  const submit = () => {
    const g = gradeLabel(q, values)
    onAnswer({
      correct: labelPassed(g.credit),
      credit: g.credit,
      pins: values,
      given: values.map((v, i) => `${i + 1}. ${v.trim() || '(blank)'}`).join('\n'),
    })
  }

  return (
    <div className="label-q">
      {!locked && (
        <div className="label-mode">
          <Segmented<Mode>
            label="How to answer"
            value={mode}
            onChange={m => {
              setMode(m)
              setActive(null)
            }}
            options={[
              { value: 'typed', label: 'Type the names' },
              { value: 'bank', label: 'Word bank' },
            ]}
          />
          <p className="hint">{mode === 'typed' ? 'Like the real exam: write each name from memory. Spelling must be close; “sheet” and “sheets” both count.' : `Easier than the exam: ${q.bank.length} words, ${q.bank.length - n} of them wrong. Pick a pin, then a word.`}</p>
        </div>
      )}
      {locked && grade && reveal && (
        <motion.p className="label-score" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <span className="label-score-n">{grade.got}</span> of {grade.total} labels right
        </motion.p>
      )}
      <div className="label-stage" data-diagram={q.diagram}>
        <LabelDiagram q={q} states={states} active={locked ? null : active} onPick={focusPin} />
      </div>

      <ol className="label-rows" aria-label="Pins">
        {q.pins.map((p, i) => {
          const st = states[i]
          const wrong = st === 'wrong'
          const cls = `label-row${st === 'right' ? ' right' : ''}${wrong ? ' wrong' : ''}${active === i && !locked ? ' active' : ''}`
          return (
            <li key={p.id} className={cls} style={{ '--d': `${i * 40}ms` } as CSSProperties}>
              {mode === 'typed' || locked ? (
                <>
                  <label className="label-n" htmlFor={`${uid}-${i}`}>
                    <span aria-hidden>{i + 1}</span>
                    <span className="sr-only">Pin {i + 1}</span>
                  </label>
                  <input
                    id={`${uid}-${i}`}
                    ref={el => {
                      inputs.current[i] = el
                    }}
                    value={values[i]}
                    title={values[i] || undefined}
                    disabled={locked}
                    placeholder={locked ? '(blank)' : 'Name'}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    onChange={e => set(i, e.target.value)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(a => (a === i ? null : a))}
                    onKeyDown={e => {
                      if (e.key !== 'Enter') return
                      e.preventDefault()
                      if (i + 1 < n) inputs.current[i + 1]?.focus()
                      else check.current?.focus()
                    }}
                  />
                </>
              ) : (
                <>
                  <button type="button" className="label-slot" aria-pressed={active === i} onClick={() => focusPin(i)}>
                    <span className="label-n" aria-hidden>
                      {i + 1}
                    </span>
                    <span className="sr-only">Pin {i + 1}: </span>
                    <span className={values[i] ? 'label-slot-word' : 'label-slot-empty'}>{values[i] || 'Choose a word'}</span>
                  </button>
                  {values[i] && (
                    <button type="button" className="label-clear" aria-label={`Clear pin ${i + 1}`} onClick={() => set(i, '')}>
                      ×
                    </button>
                  )}
                </>
              )}
              {locked && reveal && (
                <span className="label-mark" aria-hidden>
                  {st === 'right' ? '✓' : '✕'}
                </span>
              )}
              {locked && reveal && (
                <span className="sr-only">{st === 'right' ? ', right' : `, not right. Answer: ${p.accept[0]}`}</span>
              )}
              {wrong && (
                <motion.p className="label-fix" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.03 }}>
                  <strong>{p.accept[0]}</strong>
                  {p.def && <span> {p.def}</span>}
                </motion.p>
              )}
            </li>
          )
        })}
      </ol>

      {!locked && mode === 'bank' && (
        <div className="label-bank" role="group" aria-label="Word bank">
          {q.bank.map(w => {
            const at = values.findIndex(v => same(v, w))
            return (
              <button key={w} type="button" className={`label-chip${at !== -1 ? ' used' : ''}`} onClick={() => place(w)}>
                {w}
                {at !== -1 && <span className="sr-only">, placed on pin {at + 1}</span>}
              </button>
            )
          })}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {note}
      </p>
      {!locked && (
        <button ref={check} type="button" className="btn submit" onClick={submit} disabled={filled === 0}>
          Check labels{filled < n ? ` (${filled} of ${n} filled)` : ''}
        </button>
      )}
    </div>
  )
}
