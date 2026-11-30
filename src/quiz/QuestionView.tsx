import { useEffect, useMemo, useRef, useState } from 'react'
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Fill, Match, Multi, Order, Question } from './types'
import { gradeFill, gradeMatch, gradeMulti, gradeOrder, gradeTf, multiCredit, orderRowsOk } from './grade'
import { shuffle, shuffleMoved } from '../lib/random'
import { QUIET, quoted, useDndSensors, useSortSpeech } from '../lib/dnd'
import { useRovingRadios } from '../lib/roving'
import { Visual } from '../visuals/Visual'
import { OptionPlays } from '../visuals/HornButton'
import { Given, Revealed } from '../visuals/reveal'
import { BoatProfile } from '../visuals/BoatProfile'
import { PARTS } from '../content/parts'
import { LabelView } from './LabelView'
import { ListView } from './ListView'
import { SetView } from './SetView'
import { SequenceReveal } from './SequenceReveal'

export interface Answer {
  correct: boolean
  /** short description of what the person answered */
  given: string
  /** label-the-diagram: what was written against each pin, in pin order */
  pins?: string[]
  /** label-the-diagram: the share of pins right (0–1); `correct` means enough of them were (see LABEL_PASS) */
  credit?: number
  /** typed list: what was written in each blank, in order */
  entries?: string[]
}

export { answerText } from './grade'

interface Props {
  q: Question
  locked: boolean
  reveal: boolean
  onAnswer: (a: Answer) => void
}

export function QuestionView({ q, locked, reveal, onAnswer: report, focusPrompt }: Props & { focusPrompt?: boolean }) {
  const prompt = useRef<HTMLParagraphElement>(null)
  // what was answered, so the picture can mark the student's own choice as well as the right one
  const [given, setGiven] = useState<string>()
  const onAnswer = (a: Answer) => {
    setGiven(a.given)
    report(a)
  }
  // A new question gets keyboard focus so screen readers announce it and Tab starts from its options.
  useEffect(() => {
    if (focusPrompt) prompt.current?.focus({ preventScroll: true })
  }, [focusPrompt])
  return (
    <div className="question">
      <p className="q-prompt" ref={prompt} tabIndex={-1}>
        {q.prompt}
      </p>
      {q.visual && (
        <div className="q-visual">
          <Revealed.Provider value={locked && reveal}>
            <Given.Provider value={given}>
              <Visual spec={q.visual} />
            </Given.Provider>
          </Revealed.Provider>
        </div>
      )}
      {q.kind === 'mcq' && q.visual?.type === 'horn' && q.visual.mode === 'options' && <OptionPlays options={q.options} />}
      {q.kind === 'mcq' && <Choices options={q.options} correct={[q.answer]} locked={locked} reveal={reveal} onPick={i => onAnswer({ correct: i === q.answer, given: q.options[i] })} />}
      {q.kind === 'tf' && <Choices options={['True', 'False']} correct={[q.answer ? 0 : 1]} locked={locked} reveal={reveal} onPick={i => onAnswer({ correct: gradeTf(q.answer, i), given: i === 0 ? 'True' : 'False' })} />}
      {q.kind === 'multi' && <MultiView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'match' && <MatchView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'order' && <OrderView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'fill' && <FillView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'label' && <LabelView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'list' && <ListView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'set' && <SetView q={q} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
      {q.kind === 'hotspot' && <HotspotView target={q.target} locked={locked} reveal={reveal} onAnswer={onAnswer} />}
    </div>
  )
}

function Choices({ options, correct, locked, reveal, onPick }: { options: string[]; correct: number[]; locked: boolean; reveal: boolean; onPick: (i: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const numeric = options.some(o => /\bBoat [AB]\b/.test(o))
  const roving = useRovingRadios(-1, false)
  return (
    <div className="choices" role="radiogroup" aria-label="Answer options" {...roving.group}>
      {options.map((o, i) => {
        let cls = 'opt'
        // once revealed, right and wrong are a glyph and words as well as a colour (#302)
        const mark = locked && reveal ? (correct.includes(i) ? 'right' : picked === i ? 'wrong' : null) : null
        if (locked) {
          if (mark === 'right') cls += ' correct'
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
            {...roving.item(i)}
            onClick={() => {
              setPicked(i)
              onPick(i)
            }}
          >
            <span className="opt-key" aria-hidden>
              {mark === 'right' ? '✓' : mark === 'wrong' ? '✗' : numeric ? i + 1 : String.fromCharCode(65 + i)}
            </span>
            <span>
              {o}
              {mark && <span className="sr-only">{mark === 'right' ? (picked === i ? ', your answer, correct' : ', correct answer') : ', your answer, wrong'}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function MultiView({ q, locked, reveal, onAnswer }: { q: Multi } & Omit<Props, 'q'>) {
  const [sel, setSel] = useState<Set<number>>(new Set())
  const submit = () => {
    onAnswer({ correct: gradeMulti(q.answers, sel), credit: multiCredit(q.answers, sel), given: [...sel].map(i => q.options[i]).join('\n') || '(nothing)' })
  }
  return (
    <>
      <p className="hint">Select the {q.answers.length === 1 ? 'one' : q.answers.length} that apply.</p>
      <div className="choices">
        {q.options.map((o, i) => {
          const on = sel.has(i)
          const isRight = q.answers.includes(i)
          let cls = `opt check-opt${on ? ' on' : ''}`
          if (locked && reveal) cls += isRight ? ' correct' : on ? ' wrong' : ' dim'
          const mark = locked && reveal ? (isRight ? 'right' : on ? 'wrong' : null) : null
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
              <span>
                {o}
                {mark && <span className="sr-only">{mark === 'right' ? (on ? ', correct' : ', correct answer, not chosen') : ', wrong'}</span>}
              </span>
              {mark && (
                <span className={`opt-verdict ${mark}`} aria-hidden>
                  {mark === 'right' ? (on ? 'Right' : 'Also right') : 'Wrong'}
                </span>
              )}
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

const PAIR_COLORS = ['#0f3a5c', '#b0157a', '#176c3b', '#b34f0a', '#6a4bc4', '#d2232a']

function MatchView({ q, locked, reveal, onAnswer }: { q: Match } & Omit<Props, 'q'>) {
  const rights = useMemo(() => shuffleMoved(q.pairs.map(p => p[1])), [q])
  const [left, setLeft] = useState<number | null>(null)
  const [pairs, setPairs] = useState<Record<number, number>>({}) // leftIdx -> rightIdx
  const [note, setNote] = useState('')
  const pairOfRight = (r: number) => Object.entries(pairs).find(([, v]) => v === r)?.[0]
  const tapRight = (r: number) => {
    if (locked) return
    const existing = pairOfRight(r)
    if (left === null) {
      if (existing !== undefined) {
        const n = { ...pairs }
        delete n[+existing]
        setPairs(n)
        setNote(`${q.pairs[+existing][0]} and ${rights[r]} are no longer matched.`)
      } else setNote('Choose an item on the left first.')
      return
    }
    const n = { ...pairs }
    if (existing !== undefined) delete n[+existing]
    n[left] = r
    setPairs(n)
    setLeft(null)
    setNote(`${q.pairs[left][0]} matched with ${rights[r]}.`)
  }
  const complete = Object.keys(pairs).length === q.pairs.length
  const submit = () => {
    onAnswer({ correct: gradeMatch(q, rights, pairs), given: q.pairs.map((p, i) => `${p[0]} → ${rights[pairs[i]] ?? '?'}`).join('\n') })
  }
  return (
    <>
      <p className="hint">Choose an item on the left, then its match on the right. Choose a matched item again to undo it.</p>
      <div className="match">
        <div className="match-col">
          {q.pairs.map(([l], i) => {
            const paired = pairs[i] !== undefined
            const ok = locked && reveal ? rights[pairs[i]] === q.pairs[i][1] : null
            return (
              <button key={i} className={`match-item${left === i ? ' sel' : ''}${paired ? ' paired' : ''}${ok === true ? ' correct' : ok === false ? ' wrong' : ''}`} style={paired ? { borderColor: PAIR_COLORS[i % PAIR_COLORS.length] } : undefined} onClick={() => {
                if (locked) return
                setLeft(left === i ? null : i)
                setNote(left === i ? '' : `${l} selected. Now choose its match on the right.`)
              }} disabled={locked} aria-pressed={left === i}>
                {paired && (
                  <span className="pair-dot" style={{ background: PAIR_COLORS[i % PAIR_COLORS.length] }} aria-hidden>
                    {i + 1}
                  </span>
                )}
                {l}
                {paired && <span className="sr-only">, matched with {rights[pairs[i]]}</span>}
                {ok === true && (
                  <span className="match-mark" aria-hidden>
                    ✓
                  </span>
                )}
                {ok === true && <span className="sr-only">, right</span>}
                {ok === false && (
                  <span className="match-fix">
                    <span aria-hidden>✗ </span>
                    <span className="sr-only">, wrong. Answer: </span>→ {q.pairs[i][1]}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="match-col">
          {rights.map((r, j) => {
            const li = pairOfRight(j)
            return (
              <button key={j} className={`match-item right${li !== undefined ? ' paired' : ''}`} style={li !== undefined ? { borderColor: PAIR_COLORS[+li % PAIR_COLORS.length] } : undefined} onClick={() => tapRight(j)} disabled={locked}>
                {li !== undefined && (
                  <span className="pair-dot" style={{ background: PAIR_COLORS[+li % PAIR_COLORS.length] }} aria-hidden>
                    {+li + 1}
                  </span>
                )}
                {r}
                {li !== undefined && <span className="sr-only">, matched with {q.pairs[+li][0]}</span>}
              </button>
            )
          })}
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {note}
      </p>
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
  const rowsOk = orderRowsOk(q.items, items, q.requires)
  const list = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState('')
  /** which arrow button to refocus after a move, so repeated key presses keep working */
  const refocus = useRef<{ item: string; dir: 'up' | 'down' } | null>(null)
  useEffect(() => {
    const r = refocus.current
    if (!r) return
    refocus.current = null
    const btns = list.current?.querySelectorAll<HTMLButtonElement>('button[data-item]')
    const el = [...(btns ?? [])].find(b => b.dataset.item === r.item && b.dataset.dir === r.dir)
    // at the end of the list the arrow is disabled, so fall back to the opposite one
    ;(el && !el.disabled ? el : [...(btns ?? [])].find(b => b.dataset.item === r.item && !b.disabled))?.focus()
  }, [items])
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const n = [...items]
    ;[n[i], n[j]] = [n[j], n[i]]
    refocus.current = { item: items[i], dir: d < 0 ? 'up' : 'down' }
    setNote(`${items[i]} moved to position ${j + 1} of ${items.length}`)
    setItems(n)
  }
  const sensors = useDndSensors({ touch: 'handle' })
  // drags are said in the same live region as the arrow buttons, so a screen reader hears one voice (#434)
  const speech = useSortSpeech({ name: String, place: id => (id === undefined ? null : items.indexOf(String(id)) + 1 || null), total: items.length }, setNote)
  const onDragEnd = (e: DragEndEvent) => {
    speech.onDragEnd(e)
    const { active, over } = e
    if (locked || !over || active.id === over.id) return
    const from = items.indexOf(String(active.id))
    const to = items.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    setItems(arrayMove(items, from, to))
  }
  return (
    <>
      <p className="hint">Drag an item by its handle to reorder, or use the arrow buttons; with the keyboard, focus the handle, press space, then the up and down arrows, then space again. First at the top.{q.requires && ' Steps that do not depend on each other can go in either order.'}</p>
      <div ref={list}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={speech.onDragStart}
          onDragOver={speech.onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={speech.onDragCancel}
          accessibility={{
            announcements: QUIET,
            screenReaderInstructions: { draggable: 'To reorder, press space to pick up this item, the up or down arrow to move it, and space again to drop it. Escape cancels.' },
          }}
        >
          <SortableContext items={items} strategy={verticalListSortingStrategy} disabled={locked}>
            <ul className="order-list">
              {items.map((it, i) => {
                const ok = locked && reveal ? rowsOk[i] : null
                return <OrderRow key={it} it={it} i={i} n={items.length} want={q.items.indexOf(it) + 1} ok={ok} locked={locked} move={move} />
              })}
            </ul>
          </SortableContext>
        </DndContext>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {note}
      </p>
      {locked && reveal && q.frames && <SequenceReveal items={q.items} frames={q.frames} />}
      {!locked && (
        <button className="btn submit" onClick={() => onAnswer({ correct: gradeOrder(q.items, items, q.requires), given: items.join(' → ') })}>
          Check order
        </button>
      )}
    </>
  )
}

/**
 * One row of an order question. Only the grip (the dots and the number) starts a drag (mouse, finger or keyboard), so a finger swiping
 * over the text scrolls the page instead of reordering the answer (#282). The arrows stay as the precise way.
 * Once marked, each row says (not just colours) whether it is in the correct position (#302).
 */
function OrderRow({ it, i, n, want, ok, locked, move }: { it: string; i: number; n: number; want: number; ok: boolean | null; locked: boolean; move: (i: number, d: number) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: it, disabled: locked, attributes: { roleDescription: 'sortable item' } })
  const grip = locked ? {} : { ...attributes, ...listeners, 'aria-label': `Reorder ${quoted(it)}, position ${i + 1} of ${n}` }
  return (
    <li
      ref={setNodeRef}
      className={`order-item${ok === true ? ' correct' : ok === false ? ' wrong' : ''}${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <span ref={setActivatorNodeRef} className="order-grip" {...grip}>
        {!locked && (
          <span className="order-grip-dots" aria-hidden>
            ⋮⋮
          </span>
        )}
        <span className="order-n">{i + 1}</span>
        {ok !== null && (
          <span className="order-mark" aria-hidden>
            {ok ? '✓' : '✗'}
          </span>
        )}
      </span>
      <span className="order-text">
        {it}
        {ok !== null && <span className="sr-only">{ok ? ', correct position' : `, wrong position, should be number ${want}`}</span>}
      </span>
      {!locked && (
        <span className="order-btns">
          <button data-item={it} data-dir="up" aria-label={`Move ${quoted(it)} up`} onClick={() => move(i, -1)} disabled={i === 0}>
            ↑
          </button>
          <button data-item={it} data-dir="down" aria-label={`Move ${quoted(it)} down`} onClick={() => move(i, 1)} disabled={i === n - 1}>
            ↓
          </button>
        </span>
      )}
    </li>
  )
}

function FillView({ q, locked, reveal, onAnswer }: { q: Fill } & Omit<Props, 'q'>) {
  const [v, setV] = useState('')
  const check = () => onAnswer({ correct: gradeFill(q, v), given: v || '(blank)' })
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
  const [choice, setChoice] = useState('')
  const pick = (id: string) => {
    if (locked) return
    setPicked(id)
    onAnswer({ correct: id === target, given: PARTS.find(p => p.id === id)?.name ?? id })
  }
  const sorted = useMemo(() => [...PARTS].sort((a, b) => a.name.localeCompare(b.name)), [])
  return (
    <div className="q-boat">
      {!locked && (
        <div className="hotspot-list">
          <label htmlFor="hotspot-choice">Prefer the keyboard or a screen reader? Choose from the list.</label>
          <select id="hotspot-choice" value={choice} onChange={e => setChoice(e.target.value)}>
            <option value="">Choose a part…</option>
            {sorted.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button className="btn-ghost" disabled={!choice} onClick={() => pick(choice)}>
            Check answer
          </button>
        </div>
      )}
      <BoatProfile anonymous onPick={pick} active={!reveal ? picked : null} reveal={locked && reveal ? { correct: target, picked } : undefined} />
    </div>
  )
}
