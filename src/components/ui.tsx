import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { useRovingRadios } from '../lib/roving'
import '../hazards.css'
import '../examToday.css'
import '../lessonMore.css'

export function Callout({ tone = 'note', title, children }: { tone?: 'note' | 'warn' | 'exam' | 'local'; title?: string; children: ReactNode }) {
  return (
    <aside className={`callout callout-${tone}`}>
      {title && <p className="callout-title box-title">{title}</p>}
      {children}
    </aside>
  )
}

/** One fact where the course materials and current practice differ. */
export interface ExamVsTodayRow {
  /** what the fact is about, e.g. “Strong wind warning” */
  fact?: ReactNode
  /** the answer the course (slides or handout) gives, and so the one to write on the exam */
  exam: ReactNode
  /** what the regulations, Environment Canada or current practice say */
  today: ReactNode
}

/**
 * The one shape for every “the course says X, today it’s Y” note (#274): a compact two-column box headed
 * “On the exam” and “On the water today”, one row per fact. Pass `exam` and `today` for a single fact, or `rows`.
 */
export function ExamVsToday({ topic, exam, today, rows, children }: { topic?: string; exam?: ReactNode; today?: ReactNode; rows?: ExamVsTodayRow[]; children?: ReactNode }) {
  const all: ExamVsTodayRow[] = rows ?? [{ exam, today }]
  return (
    <aside className="callout callout-examtoday" aria-label={topic ? `On the exam and on the water today: ${topic}` : 'On the exam and on the water today'}>
      {topic && <p className="callout-title">{topic}</p>}
      {all.map((r, i) => (
        <div key={i} className="examtoday-row">
          {r.fact && <p className="examtoday-fact">{r.fact}</p>}
          <dl className="examtoday">
            <div className="examtoday-exam">
              <dt>On the exam</dt>
              <dd>{r.exam}</dd>
            </div>
            <div className="examtoday-today">
              <dt>On the water today</dt>
              <dd>{r.today}</dd>
            </div>
          </dl>
        </div>
      ))}
      {children && <div className="examtoday-more">{children}</div>}
    </aside>
  )
}

/** A definition list styled like chart legend entries. */
export function Legend({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="legend">
      {items.map(([k, v], i) => (
        <div key={i} className="legend-row">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Self-test list: items hidden until tapped. */
export function Recall({ title, items }: { title: string; items: ReactNode[] }) {
  const [shown, setShown] = useState<boolean[]>(() => items.map(() => false))
  const all = shown.every(Boolean)
  return (
    <div className="recall">
      <div className="recall-head">
        <p className="recall-title box-title">{title}</p>
        <button className="btn-text" onClick={() => setShown(items.map(() => !all))}>
          {all ? 'Hide all' : 'Show all'}
        </button>
      </div>
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            <button className={`recall-item${shown[i] ? ' on' : ''}`} onClick={() => setShown(s => s.map((v, j) => (j === i ? !v : v)))} aria-expanded={shown[i]}>
              <span className="recall-num">{i + 1}</span>
              <AnimatePresence mode="wait" initial={false}>
                {shown[i] ? (
                  <motion.span key="a" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    {it}
                  </motion.span>
                ) : (
                  <motion.span key="q" className="recall-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    Tap to reveal
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Numbered steps. `start` continues the numbering from an earlier list (a procedure split under headings). */
export function Steps({ items, start = 1 }: { items: ReactNode[]; start?: number }) {
  return (
    <ol className="steps" start={start === 1 ? undefined : start}>
      {items.map((it, i) => (
        <li key={i}>
          <span className="step-n">{i + start}</span>
          <div>{it}</div>
        </li>
      ))}
    </ol>
  )
}

export function Figure({ children, caption }: { children: ReactNode; caption?: ReactNode }) {
  return (
    <figure className="figure">
      {children}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label, disabled }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string; disabled?: boolean }) {
  const roving = useRovingRadios(
    options.findIndex(o => o.value === value),
    true,
  )
  return (
    <div className="segmented" role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} {...roving.group}>
      {options.map((o, i) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)} disabled={disabled} {...roving.item(i)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export interface HazardRow {
  hazard: string
  signs: ReactNode
  warning: ReactNode
  action: ReactNode
}

/**
 * The local-hazards table (standard item 25): hazard, how you identify it, the normal warning time, what to do.
 * A real table on wide screens; each row stacks as a card at phone width, with the column names shown inline.
 * Rows ease in as the table scrolls into view (not under reduced motion).
 */
export function HazardTable({ rows, caption }: { rows: HazardRow[]; caption: string }) {
  const reduce = useReducedMotion()
  return (
    <div className="hazard-table-wrap">
      <table className="hazard-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Hazard</th>
            <th scope="col">Identified by</th>
            <th scope="col">Warning time</th>
            <th scope="col">What to do</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <motion.tr key={r.hazard} initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -40px 0px' }} transition={{ duration: 0.35, delay: Math.min(i, 6) * 0.05 }}>
              <th scope="row">{r.hazard}</th>
              <td data-label="Identified by">{r.signs}</td>
              <td data-label="Warning time" className="hazard-warn">
                <span>{r.warning}</span>
              </td>
              <td data-label="What to do">{r.action}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
