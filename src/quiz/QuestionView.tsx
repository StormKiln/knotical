import { useMemo, useState } from 'react'
import { Reorder } from 'framer-motion'
import type { Fill, Match, Multi, Order, Question } from './types'
import { normalize } from './helpers'
import { shuffle } from '../lib/random'
import { Visual } from '../visuals/Visual'
import { BoatProfile } from '../visuals/BoatProfile'
import { PARTS } from '../content/parts'

export interface Answer {
  correct: boolean
  /** short description of what the person answered */
  given: string
}

interface Props {
  q: Question
  locked: boolean
  reveal: boolean
  onAnswer: (a: Answer) => void
}

export function answerText(q: Question): string {
  switch (q.kind) {
    case 'mcq':
      return q.options[q.answer]
    case 'tf':
      return q.answer ? 'True' : 'False'
    case 'multi':
      return q.answers.map(i => q.options[i]).join('\n')
    case 'match':
      return q.pairs.map(([a, b]) => `${a} → ${b}`).join('\n')
    case 'order':
      return q.items.join(' → ')
    case 'fill':
      return q.numeric ? `${q.numeric.value}${q.numeric.unit ? ' ' + q.numeric.unit : ''}` : (q.accept?.[0] ?? '')
    case 'hotspot':
      return PARTS.find(p => p.id === q.target)?.name ?? q.target
  }
}

export function QuestionView({ q, locked, reveal, onAnswer }: Props) {
  return (
    <div className="question">
      <p className="q-prompt">{q.prompt}</p>
      {q.visual && (
        <div className="q-visual">
          <Visual spec={q.visual} />
        </div>
      )}
      {q.kind === 'mcq' && <Choices options={q.options} correct={[q.answer]} locked={locked} reveal={reveal} onPick={i => onAnswer({ correct: i === q.answer, given: q.options[i] })} />}
      {q.kind === 'tf' && <Choices options={['True', 'False']} correct={[q.answer ? 0 : 1]} locked={locked} reveal={reveal} onPick={i => onAnswer({ correct: (i === 0) === q.answer, given: i === 0 ? 'True' : 'False' })} />}
      {q.kind === 'multi' && <MultiView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'match' && <MatchView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'order' && <OrderView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'fill' && <FillView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'hotspot' && <HotspotView target={q.target} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
    </div>
  )
}

function Choices({ options, correct, locked, reveal, onPick }: { options: string[]; correct: number[]; locked: boolean; reveal: boolean; onPick: (i: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const numeric = options.some(o => /\bBoat [AB]\b/.test(o))
  return (
    <div className="choices" role="radiogroup">
      {options.map((o, i) => {
        let cls = 'opt'
        if (locked) {
          if (reveal && correct.includes(i)) cls += ' correct'
          else if (picked === i) cls += reveal ? ' wrong' : ' chosen'
          else cls += ' dim'
        }
        return (
          <button
            key={i}
            className={cls}
            role="radio"
            aria-checked={picked === i}
            disabled={locked}
            onClick={() => {
              setPicked(i)
              onPick(i)
            }}
          >
            <span className="opt-key" aria-hidden>
              {numeric ? i + 1 : String.fromCharCode(65 + i)}
            </span>
            <span>{o}</span>
          </button>
        )
      })}
    </div>
  )
}

function MultiView({ q, locked, reveal, onAnswer }: { q: Multi } & Omit<Props, 'q'>) {
  const [sel, setSel] = useState<Set<number>>(new Set())
  const submit = () => {
    const ok = sel.size === q.answers.length && q.answers.every(a => sel.has(a))
    onAnswer({ correct: ok, given: [...sel].map(i => q.options[i]).join('\n') || '(nothing)' })
  }
  return (
    <>
      <div className="choices">
        {q.options.map((o, i) => {
          const on = sel.has(i)
          const isRight = q.answers.includes(i)
          let cls = `opt check-opt${on ? ' on' : ''}`
          if (locked && reveal) cls += isRight ? ' correct' : on ? ' wrong' : ' dim'
          return (
            <button
              key={i}
              className={cls}
              role="checkbox"
              aria-checked={on}
              disabled={locked}
              onClick={() =>
                setSel(s => {
                  const n = new Set(s)
                  if (n.has(i)) n.delete(i)
                  else n.add(i)
                  return n
                })
              }
            >
              <span className="opt-box" aria-hidden>
                {on ? '✓' : ''}
              </span>
              <span>{o}</span>
            </button>
          )
        })}
      </div>
      {!locked && (
        <button className="btn submit" onClick={submit} disabled={sel.size === 0}>
          Check answer
        </button>
      )}
    </>
  )
}

const PAIR_COLORS = ['#0f3a5c', '#b0157a', '#1f8a4c', '#e8731a', '#6a4bc4', '#d2232a']

function MatchView({ q, locked, reveal, onAnswer }: { q: Match } & Omit<Props, 'q'>) {
  const rights = useMemo(() => shuffle(q.pairs.map(p => p[1])), [q])
  const [left, setLeft] = useState<number | null>(null)
  const [pairs, setPairs] = useState<Record<number, number>>({}) // leftIdx -> rightIdx
  const pairOfRight = (r: number) => Object.entries(pairs).find(([, v]) => v === r)?.[0]
  const tapRight = (r: number) => {
    if (locked) return
    const existing = pairOfRight(r)
    if (left === null) {
      if (existing !== undefined) {
        const n = { ...pairs }
        delete n[+existing]
        setPairs(n)
      }
      return
    }
    const n = { ...pairs }
    if (existing !== undefined) delete n[+existing]
    n[left] = r
    setPairs(n)
    setLeft(null)
  }
  const complete = Object.keys(pairs).length === q.pairs.length
  const submit = () => {
    const ok = q.pairs.every((p, i) => rights[pairs[i]] === p[1])
    onAnswer({ correct: ok, given: q.pairs.map((p, i) => `${p[0]} → ${rights[pairs[i]] ?? '?'}`).join('\n') })
  }
  return (
    <>
      <p className="hint">Tap an item on the left, then its match on the right.</p>
      <div className="match">
        <div className="match-col">
          {q.pairs.map(([l], i) => {
            const paired = pairs[i] !== undefined
            const ok = locked && reveal ? rights[pairs[i]] === q.pairs[i][1] : null
            return (
              <button key={i} className={`match-item${left === i ? ' sel' : ''}${paired ? ' paired' : ''}${ok === true ? ' correct' : ok === false ? ' wrong' : ''}`} style={paired ? { borderColor: PAIR_COLORS[i % PAIR_COLORS.length] } : undefined} onClick={() => !locked && setLeft(left === i ? null : i)} disabled={locked}>
                {paired && <span className="pair-dot" style={{ background: PAIR_COLORS[i % PAIR_COLORS.length] }} />}
                {l}
                {ok === false && <span className="match-fix">→ {q.pairs[i][1]}</span>}
              </button>
            )
          })}
        </div>
        <div className="match-col">
          {rights.map((r, j) => {
            const li = pairOfRight(j)
            return (
              <button key={j} className={`match-item right${li !== undefined ? ' paired' : ''}`} style={li !== undefined ? { borderColor: PAIR_COLORS[+li % PAIR_COLORS.length] } : undefined} onClick={() => tapRight(j)} disabled={locked}>
                {li !== undefined && <span className="pair-dot" style={{ background: PAIR_COLORS[+li % PAIR_COLORS.length] }} />}
                {r}
              </button>
            )
          })}
        </div>
      </div>
      {!locked && (
        <button className="btn submit" onClick={submit} disabled={!complete}>
          Check answer
        </button>
      )}
    </>
  )
}

function OrderView({ q, locked, reveal, onAnswer }: { q: Order } & Omit<Props, 'q'>) {
  const [items, setItems] = useState(() => {
    let s = shuffle(q.items)
    for (let i = 0; i < 5 && s.every((x, j) => x === q.items[j]); i++) s = shuffle(q.items)
    return s
  })
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const n = [...items]
    ;[n[i], n[j]] = [n[j], n[i]]
    setItems(n)
  }
  return (
    <>
      <p className="hint">Drag to reorder, or use the arrows. First at the top.</p>
      <Reorder.Group axis="y" values={items} onReorder={locked ? () => {} : setItems} className="order-list">
        {items.map((it, i) => {
          const ok = locked && reveal ? q.items[i] === it : null
          return (
            <Reorder.Item key={it} value={it} className={`order-item${ok === true ? ' correct' : ok === false ? ' wrong' : ''}`} dragListener={!locked}>
              <span className="order-n">{i + 1}</span>
              <span className="order-text">{it}</span>
              {!locked && (
                <span className="order-btns">
                  <button aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                    ↑
                  </button>
                  <button aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                    ↓
                  </button>
                </span>
              )}
            </Reorder.Item>
          )
        })}
      </Reorder.Group>
      {!locked && (
        <button className="btn submit" onClick={() => onAnswer({ correct: items.every((x, i) => x === q.items[i]), given: items.join(' → ') })}>
          Check order
        </button>
      )}
    </>
  )
}

function FillView({ q, locked, reveal, onAnswer }: { q: Fill } & Omit<Props, 'q'>) {
  const [v, setV] = useState('')
  const check = () => {
    let ok = false
    if (q.numeric) {
      const n = parseFloat(v.replace(/[^0-9.\-]/g, ''))
      ok = !isNaN(n) && Math.abs(n - q.numeric.value) <= (q.numeric.tol ?? 0) + 1e-9
    } else {
      const g = normalize(v)
      const squash = (x: string) => x.replace(/ /g, '').replace(/s$/, '')
      ok = (q.accept ?? []).some(a => normalize(a) === g || squash(normalize(a)) === squash(g))
    }
    onAnswer({ correct: ok, given: v || '(blank)' })
  }
  return (
    <form
      className="fill"
      onSubmit={e => {
        e.preventDefault()
        if (!locked && v.trim()) check()
      }}
    >
      <div className={`fill-row${locked && reveal ? ' revealed' : ''}`}>
        <input value={v} onChange={e => setV(e.target.value)} disabled={locked} placeholder={q.placeholder ?? (q.numeric ? 'Number' : 'Your answer')} inputMode={q.numeric || q.placeholder === 'HHMM' ? 'decimal' : 'text'} autoComplete="off" autoCapitalize="off" aria-label="Your answer" />
        {q.numeric?.unit && <span className="unit">{q.numeric.unit}</span>}
      </div>
      {!locked && (
        <button className="btn submit" type="submit" disabled={!v.trim()}>
          Check answer
        </button>
      )}
    </form>
  )
}

function HotspotView({ target, locked, reveal, onAnswer }: { target: string } & Omit<Props, 'q'>) {
  const [picked, setPicked] = useState<string | null>(null)
  return (
    <div className="q-boat">
      <BoatProfile
        anonymous
        onPick={id => {
          if (locked) return
          setPicked(id)
          onAnswer({ correct: id === target, given: PARTS.find(p => p.id === id)?.name ?? id })
        }}
        active={!reveal ? picked : null}
        reveal={locked && reveal ? { correct: target, picked } : undefined}
      />
    </div>
  )
}
