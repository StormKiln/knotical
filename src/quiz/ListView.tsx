import { useId, useRef, useState, type CSSProperties } from 'react'
import { motion } from 'framer-motion'
import type { ListQ } from './types'
import { gradeList, listBlanks, listPassed } from './grade'
import type { Answer } from './QuestionView'

interface Props {
  q: ListQ
  locked: boolean
  reveal: boolean
  onAnswer: (a: Answer) => void
  /** a finished answer to show (the results screen), instead of a blank form */
  initial?: string[]
}

/**
 * "Name the N …": one typed blank per answer, in any order. The blanks are one labelled group; Enter moves to the next
 * blank and from the last to the check button. Once checked, each blank shows right or wrong and whatever was never
 * named is listed with every spelling that would have counted.
 */
export function ListView({ q, locked, reveal, onAnswer, initial }: Props) {
  const uid = useId()
  const n = listBlanks(q)
  const any = n < q.answers.length
  const noun = q.noun ?? 'answer'
  const [values, setValues] = useState<string[]>(() => initial ?? Array.from({ length: n }, () => ''))
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const check = useRef<HTMLButtonElement>(null)
  const grade = locked ? gradeList(q, values) : null
  const filled = values.filter(v => v.trim()).length
  const set = (i: number, v: string) => setValues(s => s.map((x, j) => (j === i ? v : x)))

  const submit = () => {
    const g = gradeList(q, values)
    onAnswer({
      correct: listPassed(g.credit),
      credit: g.credit,
      entries: values,
      given: values.map(v => v.trim() || '(blank)').join('\n'),
    })
  }

  return (
    <div className="list-q">
      {!locked && <p className="hint" id={`${uid}-hint`}>{`Type ${any ? `any ${n}` : n} ${noun}${n === 1 ? '' : 's'}, in any order. Naming the same one twice only counts once.`}</p>}
      {locked && grade && reveal && (
        <motion.p className="label-score" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <span className="label-score-n">{grade.got}</span> of {grade.total} right
        </motion.p>
      )}
      <div role="group" aria-label={`${n} blanks, any order`} aria-describedby={locked ? undefined : `${uid}-hint`}>
        <ol className="label-rows list-rows">
          {values.map((v, i) => {
            const st = grade ? (reveal ? (grade.right[i] ? 'right' : 'wrong') : 'done') : v.trim() ? 'filled' : 'idle'
            return (
              <li key={i} className={`label-row${st === 'right' ? ' right' : ''}${st === 'wrong' ? ' wrong' : ''}`} style={{ '--d': `${i * 40}ms` } as CSSProperties}>
                <label className="label-n" htmlFor={`${uid}-${i}`}>
                  <span aria-hidden>{i + 1}</span>
                  <span className="sr-only">
                    {noun} {i + 1} of {n}
                  </span>
                </label>
                <input
                  id={`${uid}-${i}`}
                  ref={el => {
                    inputs.current[i] = el
                  }}
                  value={v}
                  title={v || undefined}
                  disabled={locked}
                  placeholder={locked ? '(blank)' : 'Type one'}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  onChange={e => set(i, e.target.value)}
                  onKeyDown={e => {
                    if (e.key !== 'Enter') return
                    e.preventDefault()
                    if (i + 1 < n) inputs.current[i + 1]?.focus()
                    else check.current?.focus()
                  }}
                />
                {locked && reveal && (
                  <span className="label-mark" aria-hidden>
                    {st === 'right' ? '✓' : '✕'}
                  </span>
                )}
                {locked && reveal && <span className="sr-only">{st === 'right' ? ', right' : v.trim() ? ', not right' : ', left blank'}</span>}
              </li>
            )
          })}
        </ol>
      </div>
      {locked && grade && reveal && grade.got < grade.total && grade.missed.length > 0 && (
        <motion.div className="list-missed" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <p className="label-fix">
            <strong>{any ? 'Others that would have counted:' : 'Not named:'}</strong>
          </p>
          <ul>
            {grade.missed.map(a => (
              <li key={a} className="label-fix">
                <strong>{q.answers[a][0]}</strong>
                {q.answers[a].length > 1 && <span> (also accepted: {q.answers[a].slice(1).join(', ')})</span>}
              </li>
            ))}
          </ul>
        </motion.div>
      )}
      {!locked && (
        <button ref={check} type="button" className="btn submit" onClick={submit} disabled={filled === 0}>
          Check answers{filled < n ? ` (${filled} of ${n} filled)` : ''}
        </button>
      )}
    </div>
  )
}
